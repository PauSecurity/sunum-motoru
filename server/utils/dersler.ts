import { existsSync } from 'node:fs'
import { mkdir, readdir, readFile, stat, unlink, writeFile } from 'node:fs/promises'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse, stringify } from 'yaml'
import {
  dersSemasi,
  type DersAdim,
  type DersKaynak,
  type DersOzeti,
  type KaynakBolum,
  type Sahne,
  type YukluDers,
} from '#shared/ders'

// dersler/<id>/ders.yaml dosyalarını çalışma anında okur ve doğrular.
// Derleme gerekmez: dosyayı değiştir, panelden "Dersleri yeniden yükle".

const MEDYA_UZANTILARI = /\.(mp4|webm|mov|gif|png|jpe?g|webp|mp3|ogg|wav)$/i

export function derslerKlasoru() {
  const k = useRuntimeConfig().derslerKlasoru as string
  return resolve(k || join(process.cwd(), 'dersler'))
}

function dosyaYolu(dersId: string, yol: string) {
  const temiz = yol.replace(/^\.\//, '')
  return `/ders-dosya/${encodeURIComponent(dersId)}/${temiz.split('/').map(encodeURIComponent).join('/')}`
}

function yolCoz(dersId: string, deger: string) {
  // Tam adresler (https://…, /…, data:…) olduğu gibi kalır; göreli yollar ders klasörüne bağlanır.
  return /^([a-z][a-z0-9+.-]*:|\/)/i.test(deger) ? deger : dosyaYolu(dersId, deger)
}

export function sahneHazirla(dersId: string, s: Sahne): Sahne {
  const klasor = join(derslerKlasoru(), dersId)
  const k = { ...s } as any
  if (typeof k.src === 'string') k.src = yolCoz(dersId, k.src)
  if (typeof k.gorsel === 'string') k.gorsel = yolCoz(dersId, k.gorsel)
  if (k.tur === 'metin') {
    k.metin = k.metin.replace(/\]\((?![a-z][a-z0-9+.-]*:|\/|#)([^)\s]+)/gi, (_: string, p: string) => `](${dosyaYolu(dersId, p)}`)
  }
  if (k.tur === 'ozel') {
    const kok = join(klasor, 'sahneler', k.ad)
    const var_ = (d: string) => existsSync(join(kok, d))
    if (!var_('index.html') && !var_('ogrenci.html')) {
      throw new Error(`özel sahne bulunamadı: sahneler/${k.ad}/index.html (ya da ogrenci.html) yok`)
    }
    const url = (d: string) => dosyaYolu(dersId, `sahneler/${k.ad}/${d}`)
    const ana = var_('index.html') ? 'index.html' : 'ogrenci.html'
    k.dosyalar = {
      sahne: url(ana),
      ogrenci: url(var_('ogrenci.html') ? 'ogrenci.html' : ana),
      panel: url(var_('panel.html') ? 'panel.html' : ana),
      sunucu: var_('sunucu.mjs'),
    }
  }
  return k
}

function yolYaz(yol: PropertyKey[], bolumKaynak: (string | null)[] = []) {
  const p = [...yol]
  const parcalar: string[] = []
  if (p[0] === 'bolumler' && typeof p[1] === 'number') {
    const kaynak = bolumKaynak[p[1]]
    parcalar.push(kaynak ?? `${p[1] + 1}. bölüm`)
    p.splice(0, 2)
    if ((p[0] as PropertyKey) === 'adimlar' && typeof p[1] === 'number') {
      parcalar.push(`${p[1] + 1}. adım`)
      p.splice(0, 2)
    }
  }
  const kalan = p.map(x => (typeof x === 'number' ? `[${x}]` : `.${String(x)}`)).join('').replace(/^\./, '')
  if (kalan) parcalar.push(kalan)
  return parcalar.join(' › ') || '(kök)'
}

// ders.yaml'daki "bolumler/01-giris.yaml" gibi göreli bir yolu güvenle okur.
// Dönen değer o bölüm dosyasının ham içeriğidir ({ ad, adimlar }).
async function bolumDosyaOku(klasor: string, yol: string): Promise<unknown> {
  const temiz = String(yol).replace(/^\.\//, '')
  const tam = resolve(klasor, temiz)
  if (tam !== resolve(klasor) && !tam.startsWith(resolve(klasor) + sep)) {
    throw new Error(`bölüm dosyası ders klasörü dışında: ${temiz}`)
  }
  try {
    return parse(await readFile(tam, 'utf8'))
  } catch (e: any) {
    throw new Error(`bölüm dosyası okunamadı (${temiz}): ${e.message}`)
  }
}

async function dersOku(id: string): Promise<YukluDers> {
  const klasor = join(derslerKlasoru(), id)
  let ham: any
  try {
    ham = parse(await readFile(join(klasor, 'ders.yaml'), 'utf8'))
  } catch (e: any) {
    throw new Error(`ders.yaml okunamadı: ${e.message}`)
  }

  // Bölümler ayrı dosyalara bölünebilir: ders.yaml'da yol (metin) yazılır, buraya gömülür.
  // bolumKaynak[i] dolu ise o bölüm bir dosyadan geldi; hata mesajları o dosyayı gösterir.
  const bolumKaynak: (string | null)[] = []
  if (ham && Array.isArray(ham.bolumler)) {
    const cozulmus: unknown[] = []
    for (const b of ham.bolumler) {
      if (typeof b === 'string') {
        bolumKaynak.push(b.replace(/^\.\//, ''))
        cozulmus.push(await bolumDosyaOku(klasor, b))
      } else {
        bolumKaynak.push(null)
        cozulmus.push(b)
      }
    }
    ham.bolumler = cozulmus
  }

  const sonuc = dersSemasi.safeParse(ham)
  if (!sonuc.success) {
    throw new Error(
      sonuc.error.issues
        .slice(0, 6)
        .map(i => `${yolYaz(i.path, bolumKaynak)}: ${i.message}`)
        .join('\n'),
    )
  }
  const d = sonuc.data
  const adimlar: DersAdim[] = []
  const bolumler: YukluDers['bolumler'] = []
  const idler = new Set<string>()

  d.bolumler.forEach((bolum, bi) => {
    bolumler.push({ ad: bolum.ad, ilkAdim: adimlar.length })
    bolum.adimlar.forEach((a, ai) => {
      // Editörde "gizle" ile pasif yapılmış adım: dosyada durur, derste gösterilmez.
      if (a.pasif) return
      const yer = `${bolumKaynak[bi] ?? `${bi + 1}. bölüm`} › ${ai + 1}. adım`
      const adimId = a.id ?? `b${bi + 1}a${ai + 1}`
      if (idler.has(adimId)) throw new Error(`${yer}: "${adimId}" kimliği iki kez kullanılmış`)
      idler.add(adimId)
      for (const s of [a.sahne, a.ogrenci]) {
        if (s?.tur === 'soru') {
          for (const i of Array.isArray(s.dogru) ? s.dogru : [s.dogru])
            if (i >= s.secenekler.length) throw new Error(`${yer}: "dogru" (${i}) seçenek sayısından büyük; ilk seçenek 0`)
        }
      }
      try {
        let sahne = a.sahne && sahneHazirla(id, a.sahne)
        let ogrenci = a.ogrenci && sahneHazirla(id, a.ogrenci)
        // Aynı özel sahne iki yüzde de kullanılıyorsa ayar, panel, puan gibi alanlar bir kez yazılır
        if (sahne?.tur === 'ozel' && ogrenci?.tur === 'ozel' && sahne.ad === ogrenci.ad) {
          sahne = ogrenci = { ...sahne, ...ogrenci }
        }
        adimlar.push({
          no: adimlar.length,
          id: adimId,
          bolumNo: bi,
          bolumAd: bolum.ad,
          sahne,
          ogrenci,
          not: a.not,
        })
      } catch (e: any) {
        throw new Error(`${yer}: ${e.message}`)
      }
    })
  })

  const ozelSahneler = (await readdir(join(klasor, 'sahneler'), { withFileTypes: true }).catch(() => []))
    .filter(g => g.isDirectory() && /^[a-z0-9-]+$/.test(g.name))
    .map(g => g.name)

  return {
    id,
    ad: d.ad,
    aciklama: d.aciklama,
    duzen: d.duzen,
    puanGoster: d.puanGoster,
    bolumler,
    adimlar,
    ozelSahneler,
  }
}

const onbellek = new Map<string, { ders?: YukluDers; hata?: string }>()

function gecerliId(id: string) {
  return /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/.test(id)
}

export async function dersleriYukle(): Promise<DersOzeti[]> {
  const kok = derslerKlasoru()
  const girdiler = await readdir(kok, { withFileTypes: true }).catch(() => [])
  const liste: DersOzeti[] = []
  onbellek.clear()
  for (const g of girdiler) {
    if (!g.isDirectory() || !gecerliId(g.name)) continue
    if (!existsSync(join(kok, g.name, 'ders.yaml'))) continue
    try {
      const ders = await dersOku(g.name)
      onbellek.set(g.name, { ders })
      liste.push({ id: ders.id, ad: ders.ad, aciklama: ders.aciklama, duzen: ders.duzen, adimSayisi: ders.adimlar.length })
    } catch (e: any) {
      onbellek.set(g.name, { hata: e.message })
      liste.push({ id: g.name, ad: g.name, duzen: 'sunum', adimSayisi: 0, hata: e.message })
    }
  }
  return liste.sort((a, b) => a.ad.localeCompare(b.ad, 'tr'))
}

export async function dersAl(id: string, taze = false): Promise<YukluDers> {
  if (!gecerliId(id)) throw new Error('Geçersiz ders adı')
  if (taze || !onbellek.has(id)) {
    try {
      onbellek.set(id, { ders: await dersOku(id) })
    } catch (e: any) {
      onbellek.set(id, { hata: e.message })
    }
  }
  const k = onbellek.get(id)!
  if (k.hata) throw new Error(k.hata)
  return k.ders!
}

// --- Editör: dersin ham kaynağını oku/yaz (yalnızca öğretmen çağırır) ---

// Türkçe başlıklardan dosya adı için güvenli bir slug üretir.
function slugYap(s: string): string {
  const tr: Record<string, string> = {
    ç: 'c', Ç: 'c', ğ: 'g', Ğ: 'g', ı: 'i', İ: 'i', ö: 'o', Ö: 'o', ş: 's', Ş: 's', ü: 'u', Ü: 'u',
  }
  return String(s)
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, c => tr[c] ?? c) // Türkçe harfleri küçültmeden eşle (İ → i)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // kalan birleşik aksanları at
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

// Ham, düzenlenebilir kaynak: dosyalara bölünmüş haliyle, pasif adımlar dahil, yollar olduğu gibi.
export async function dersKaynakOku(id: string): Promise<DersKaynak> {
  if (!gecerliId(id)) throw new Error('Geçersiz ders adı')
  const klasor = join(derslerKlasoru(), id)
  let ham: any
  try {
    ham = parse(await readFile(join(klasor, 'ders.yaml'), 'utf8'))
  } catch (e: any) {
    throw new Error(`ders.yaml okunamadı: ${e.message}`)
  }
  const bolumler: KaynakBolum[] = []
  for (const b of Array.isArray(ham?.bolumler) ? ham.bolumler : []) {
    if (typeof b === 'string') {
      const icerik: any = await bolumDosyaOku(klasor, b)
      bolumler.push({
        dosya: b.replace(/^\.\//, ''),
        ad: String(icerik?.ad ?? ''),
        adimlar: Array.isArray(icerik?.adimlar) ? icerik.adimlar : [],
      })
    } else {
      bolumler.push({
        dosya: null,
        ad: String(b?.ad ?? ''),
        adimlar: Array.isArray(b?.adimlar) ? b.adimlar : [],
      })
    }
  }
  const ozelSahneler = (await readdir(join(klasor, 'sahneler'), { withFileTypes: true }).catch(() => []))
    .filter(g => g.isDirectory() && /^[a-z0-9-]+$/.test(g.name))
    .map(g => g.name)
  return {
    id,
    ad: String(ham?.ad ?? ''),
    aciklama: typeof ham?.aciklama === 'string' ? ham.aciklama : undefined,
    duzen: ham?.duzen ?? 'ayri-ekranlar',
    puanGoster: !!ham?.puanGoster,
    ozelSahneler,
    bolumler,
  }
}

// Kaynağı doğrular ve bölüm başına dosyalara + manifest'e yazar. Bozuk ders kaydedilmez.
export async function dersKaynakYaz(id: string, kaynak: DersKaynak): Promise<void> {
  if (!gecerliId(id)) throw new Error('Geçersiz ders adı')
  const klasor = join(derslerKlasoru(), id)
  if (!existsSync(klasor)) throw new Error('Ders klasörü yok')
  if (!Array.isArray(kaynak?.bolumler) || kaynak.bolumler.length === 0)
    throw new Error('En az bir bölüm olmalı')

  // 1) Doğrula: bütün bölümleri gömüp dersSemasi ile kontrol et.
  const gomulu = {
    ad: kaynak.ad,
    ...(kaynak.aciklama ? { aciklama: kaynak.aciklama } : {}),
    duzen: kaynak.duzen,
    puanGoster: !!kaynak.puanGoster,
    bolumler: kaynak.bolumler.map(b => ({ ad: b.ad, adimlar: b.adimlar })),
  }
  const sonuc = dersSemasi.safeParse(gomulu)
  if (!sonuc.success) {
    const adlar = kaynak.bolumler.map(b => b.ad)
    throw new Error(sonuc.error.issues.slice(0, 8).map(i => `${yolYaz(i.path, adlar)}: ${i.message}`).join('\n'))
  }
  // Özel sahnelerin klasörü gerçekten var mı? Erken ve net hata ver.
  for (const b of kaynak.bolumler) {
    for (const [ai, a] of b.adimlar.entries()) {
      for (const s of [a.sahne, a.ogrenci]) {
        if (s && (s as any).tur === 'ozel') {
          const kok = join(klasor, 'sahneler', (s as any).ad)
          if (!existsSync(join(kok, 'index.html')) && !existsSync(join(kok, 'ogrenci.html')))
            throw new Error(`${b.ad} › ${ai + 1}. adım: özel sahne yok (sahneler/${(s as any).ad})`)
        }
      }
    }
  }

  // 2) Bölüm dosya adlarını belirle: var olan geçerli ad korunur, yeni bölüme üretilir.
  const bolDir = join(klasor, 'bolumler')
  await mkdir(bolDir, { recursive: true })
  const refs: string[] = []
  kaynak.bolumler.forEach((b, i) => {
    let dosya = (b.dosya ?? '').replace(/^\.\//, '')
    const guvenli = /^bolumler\/[a-z0-9][a-z0-9-]*\.yaml$/i.test(dosya)
    if (!guvenli || refs.includes(dosya)) {
      const temel = `bolumler/${String(i + 1).padStart(2, '0')}-${slugYap(b.ad) || 'bolum'}`
      dosya = `${temel}.yaml`
      let n = 2
      while (refs.includes(dosya)) dosya = `${temel}-${n++}.yaml`
    }
    refs.push(dosya)
  })

  // 3) Bölüm dosyalarını yaz.
  for (const [i, b] of kaynak.bolumler.entries()) {
    const header = `# ${b.ad}\n# Ders bölümü. Bölüm sırası ve üst bilgi: ../ders.yaml · Format: dersler/README.md\n`
    await writeFile(join(klasor, refs[i]!), header + stringify({ ad: b.ad, adimlar: b.adimlar }, { lineWidth: 0 }))
  }

  // 4) Manifest (ders.yaml).
  const index: Record<string, unknown> = {
    ad: kaynak.ad,
    ...(kaynak.aciklama ? { aciklama: kaynak.aciklama } : {}),
    duzen: kaynak.duzen,
    puanGoster: !!kaynak.puanGoster,
    bolumler: refs,
  }
  const idxHeader =
    `# ${kaynak.ad} — ders dizini (manifest)\n` +
    `# Üst bilgi + bölüm sırası. İçerik: bolumler/*.yaml ya da panelde "Ders düzenle".\n` +
    `# Format rehberi: dersler/README.md\n`
  await writeFile(join(klasor, 'ders.yaml'), idxHeader + stringify(index, { lineWidth: 0 }))

  // 5) Artık kullanılmayan bölüm dosyalarını temizle (yalnızca bolumler/*.yaml).
  for (const d of await readdir(bolDir).catch(() => [] as string[])) {
    if (/\.yaml$/i.test(d) && !refs.includes(`bolumler/${d}`)) await unlink(join(bolDir, d)).catch(() => {})
  }

  // 6) Önbelleği tazele; açık oda panelde "↻ Ders" ile güncel kaynağı yükler.
  onbellek.delete(id)
}

export async function dersOlustur(ad: string): Promise<string> {
  const temizAd = String(ad ?? '').trim()
  if (!temizAd) throw new Error('Ders adı boş olamaz')
  const baz = slugYap(temizAd) || 'yeni-ders'
  const kok = derslerKlasoru()
  let id = baz
  let n = 2
  while (existsSync(join(kok, id))) id = `${baz}-${n++}`
  const klasor = join(kok, id)
  await mkdir(join(klasor, 'bolumler'), { recursive: true })
  await mkdir(join(klasor, 'medya'), { recursive: true })
  await mkdir(join(klasor, 'sahneler'), { recursive: true })
  await dersKaynakYaz(id, {
    id,
    ad: temizAd,
    duzen: 'ayri-ekranlar',
    puanGoster: false,
    ozelSahneler: [],
    bolumler: [
      {
        dosya: 'bolumler/01-giris.yaml',
        ad: 'Giriş',
        adimlar: [{ sahne: { tur: 'kapak', baslik: temizAd } }],
      },
    ],
  })
  return id
}

export async function memeleriListele(): Promise<string[]> {
  const kok = join(derslerKlasoru(), '_memeler')
  const dosyalar = await readdir(kok).catch(() => [] as string[])
  return dosyalar.filter(d => MEDYA_UZANTILARI.test(d)).sort().map(d => dosyaYolu('_memeler', d))
}

// --- Özel sahnelerin sunucu modülleri (sunucu.mjs) ---

export interface OzelModul {
  baslat?: (ctx: any) => void
  mesaj?: (ctx: any, veri: unknown, kimden: any, hedef?: unknown) => void
  kaydet?: (ctx: any, veri: unknown, kimden: any) => void
  komut?: (ctx: any, komut: string, veri: unknown) => void
  // Bir öğrenci odadan atıldığında (kişisel kaydı silinmeden önce bir kez) çağrılır
  ayrildi?: (ctx: any, ogrenciId: string) => void
}

// Derleyicinin dokunmaması için dinamik import çalışma anında kurulur.
const dinamikImport = new Function('u', 'return import(u)') as (u: string) => Promise<any>

export async function ozelModulleriYukle(ders: YukluDers): Promise<Map<string, OzelModul>> {
  const moduller = new Map<string, OzelModul>()
  for (const ad of ders.ozelSahneler) {
    const dosya = join(derslerKlasoru(), ders.id, 'sahneler', ad, 'sunucu.mjs')
    const s = await stat(dosya).catch(() => null)
    if (!s) continue
    try {
      const m = await dinamikImport(`${pathToFileURL(dosya).href}?v=${s.mtimeMs}`)
      moduller.set(ad, (m.default ?? m) as OzelModul)
    } catch (e: any) {
      throw new Error(`sahneler/${ad}/sunucu.mjs yüklenemedi: ${e.message}`)
    }
  }
  return moduller
}
