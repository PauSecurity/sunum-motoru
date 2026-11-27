import type { Peer } from 'crossws'
import { randomBytes, randomInt } from 'node:crypto'
import {
  etkilesimliMi,
  etkinlikSahnesi,
  sahneSemasi,
  sahneYuzu,
  type Duzen,
  type Sahne,
  type SahneOf,
  type YukluDers,
} from '#shared/ders'
import type {
  EtkinlikGorunumu,
  Hedef,
  IstemciMesaji,
  Kimden,
  Meme,
  OdaBilgisi,
  OgrenciDurumu,
  OgretmenDurumu,
  OgretmenEtkinlik,
  OgretmenKomutu,
  OzelDurum,
  OzelHedef,
  Rol,
  SahneDurumu,
  SiraSatiri,
  YayinOzeti,
  Yuz,
} from '#shared/protokol'
import { gizle, turMantigi, type Asama, type Etkinlik } from '../turler'

// Odanın tüm durumu burada, bellekte. İstemciler yalnızca gösterir; her değişiklikten sonra
// kirlet() çağrılır ve kısa bir gecikmeyle her bağlantıya kendi rolüne göre tam durum gider.

export interface Ogrenci {
  id: string
  gizli: string
  ad: string
  grup: string | null
  puan: number
  baglanti: number
  katilma: number
}

type YayinKaynagi = { adim: number } | { sahne: Sahne; etkinlikId: string | null }

interface Yayin {
  id: string
  kaynak: YayinKaynagi
}

interface OzelEtkinlik {
  ortak: Record<string, unknown>
  kisisel: Map<string, Record<string, unknown>>
  gizli: Record<string, unknown>
  puanlar: Map<string, number>
}

interface OdaEtkinlik extends Etkinlik {
  ozel?: OzelEtkinlik
}

export interface Es {
  peer: Peer
  rol: Rol
  oda: Oda
  ogrenciId?: string
  son: string
  kova: number
  kovaZaman: number
}

export interface Oda {
  kod: string
  ders: YukluDers
  moduller: Map<string, OzelModul>
  duzen: Duzen
  puanGoster: boolean
  katilimKapali: boolean
  kilit: boolean
  qr: boolean
  haritaAcik: boolean
  adimNo: number
  sahneOzel: Yayin | null
  herkes: Yayin | null
  grupYayinlari: Map<string, Yayin>
  kisiYayinlari: Map<string, Yayin>
  ogrenciler: Map<string, Ogrenci>
  gruplar: string[]
  etkinlikler: Map<string, OdaEtkinlik>
  meme: Meme | null
  memeSayac: number
  sonMeme: string | null
  anlikSayac: number
  esler: Set<Es>
  zamanlayici: ReturnType<typeof setTimeout> | null
  olusturma: number
  sonHareket: number
}

const g = globalThis as any
export const odalar: Map<string, Oda> = (g.__dersOdalari ??= new Map())

// --- Yardımcılar ---

export function adTemizle(ad: unknown, uzunluk = 24): string {
  if (typeof ad !== 'string') return ''
  return ad
    .replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, uzunluk)
}

const nesneMi = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)

function sahneBasligi(s: Sahne): string {
  const k = s as any
  const metin = k.baslik ?? k.soru ?? k.metin ?? k.ad ?? ''
  return (String(metin).split('\n')[0] || s.tur).slice(0, 60)
}

function karistir<T>(dizi: T[]) {
  for (let i = dizi.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[dizi[i], dizi[j]] = [dizi[j]!, dizi[i]!]
  }
  return dizi
}

// --- Oda yaşam döngüsü ---

export async function odaAc(dersId: string, duzen?: Duzen): Promise<Oda> {
  const ders = await dersAl(dersId, true)
  const moduller = await ozelModulleriYukle(ders)
  let kod: string
  do kod = String(randomInt(1000, 10000))
  while (odalar.has(kod))

  const oda: Oda = {
    kod,
    ders,
    moduller,
    duzen: duzen ?? (ders.duzen === 'sunum' ? 'ortak-ekran' : ders.duzen),
    puanGoster: ders.puanGoster,
    katilimKapali: false,
    kilit: false,
    qr: false,
    haritaAcik: false,
    adimNo: 0,
    sahneOzel: null,
    herkes: null,
    grupYayinlari: new Map(),
    kisiYayinlari: new Map(),
    ogrenciler: new Map(),
    gruplar: [],
    etkinlikler: new Map(),
    meme: null,
    memeSayac: 0,
    sonMeme: null,
    anlikSayac: 0,
    esler: new Set(),
    zamanlayici: null,
    olusturma: Date.now(),
    sonHareket: Date.now(),
  }
  odalar.set(kod, oda)
  adimaGit(oda, 0)
  return oda
}

export function odaKapat(oda: Oda) {
  for (const e of oda.etkinlikler.values()) ozelDurdur(e)
  const msg = JSON.stringify({ t: 'kapandi' })
  for (const es of oda.esler) {
    es.peer.send(msg)
    es.peer.close(1000, 'kapandi')
  }
  oda.esler.clear()
  if (oda.zamanlayici) clearTimeout(oda.zamanlayici)
  odalar.delete(oda.kod)
}

export function ogrenciEkle(oda: Oda, hamAd: string): Ogrenci | string {
  if (oda.katilimKapali) return 'Bu odaya katılım kapalı'
  if (oda.ogrenciler.size >= 300) return 'Oda dolu'
  const temel = adTemizle(hamAd)
  if (!temel) return 'Bir ad yaz'
  const adlar = new Set([...oda.ogrenciler.values()].map(o => o.ad.toLocaleLowerCase('tr')))
  let ad = temel
  for (let n = 2; adlar.has(ad.toLocaleLowerCase('tr')); n++) ad = `${temel} ${n}`
  const o: Ogrenci = {
    id: randomBytes(8).toString('hex'),
    gizli: randomBytes(18).toString('base64url'),
    ad,
    grup: null,
    puan: 0,
    baglanti: 0,
    katilma: Date.now(),
  }
  oda.ogrenciler.set(o.id, o)
  kirlet(oda)
  return o
}

// --- Yayın ve etkinlik ---

function etkinlikHazirla(oda: Oda, id: string, sahne: Sahne): OdaEtkinlik {
  let e = oda.etkinlikler.get(id)
  if (!e) {
    e = {
      id,
      sahne,
      baslangic: Date.now(),
      acik: true,
      gosterildi: false,
      sonucGoster: !!turMantigi(sahne.tur).varsayilanSonucGoster,
      sahnede: false,
      asama: 'cevap',
      cevaplar: new Map(),
      secili: new Set(),
      ek: {},
    }
    oda.etkinlikler.set(id, e)
    if (sahne.tur === 'ozel') ozelBaslat(oda, e)
  } else {
    e.sahne = sahne
    // Henüz kimse cevaplamadıysa süre yeniden başlar
    if (e.cevaplar.size === 0) e.baslangic = Date.now()
  }
  return e
}

export function adimaGit(oda: Oda, no: number, hedef?: Hedef) {
  no = Math.min(Math.max(Math.trunc(no) || 0, 0), oda.ders.adimlar.length - 1)
  const adim = oda.ders.adimlar[no]!
  const es = etkinlikSahnesi(adim)
  if (es) etkinlikHazirla(oda, adim.id, es)
  const yayin: Yayin = { id: `a${no}`, kaynak: { adim: no } }
  hedefle(oda, yayin, hedef)
  if (!hedef || hedef.tur === 'herkes') {
    oda.adimNo = no
    oda.sahneOzel = null
  }
  kirlet(oda)
}

function hedefle(oda: Oda, yayin: Yayin, hedef?: Hedef) {
  if (!hedef || hedef.tur === 'herkes') {
    oda.herkes = yayin
    oda.grupYayinlari.clear()
    oda.kisiYayinlari.clear()
  } else if (hedef.tur === 'grup') {
    oda.grupYayinlari.set(hedef.grup, yayin)
    // Gruptaki kişilerin bireysel yayınları da bu yayına bırakılır
    for (const o of oda.ogrenciler.values()) if (o.grup === hedef.grup) oda.kisiYayinlari.delete(o.id)
  } else {
    oda.kisiYayinlari.set(hedef.id, yayin)
  }
}

function yayinCoz(oda: Oda, yayin: Yayin | null | undefined): Yuz | null {
  if (!yayin) return null
  const k = yayin.kaynak
  if ('adim' in k) {
    const adim = oda.ders.adimlar[k.adim]
    if (!adim) return null
    const etkinlikId = etkinlikSahnesi(adim) ? adim.id : null
    if (adim.ogrenci) return { id: yayin.id, sahne: adim.ogrenci, etkinlikId }
    if (oda.duzen === 'ayri-ekranlar') return { id: `${yayin.id}-ayna`, sahne: sahneYuzu(adim), etkinlikId, ayna: true }
    return null
  }
  return { id: yayin.id, sahne: k.sahne, etkinlikId: k.etkinlikId }
}

function sahneYuzuAl(oda: Oda): Yuz {
  if (oda.sahneOzel) return yayinCoz(oda, oda.sahneOzel)!
  const adim = oda.ders.adimlar[oda.adimNo]!
  const es = etkinlikSahnesi(adim)
  // Slayt + öğrenci etkinliği olan adımda öğretmen isterse projeksiyona etkinliğin kendisi gelir
  if (es && !etkilesimliMi(sahneYuzu(adim)) && oda.etkinlikler.get(adim.id)?.sahnede) {
    return { id: `a${oda.adimNo}-etkinlik`, sahne: es, etkinlikId: adim.id }
  }
  return { id: `a${oda.adimNo}`, sahne: sahneYuzu(adim), etkinlikId: es ? adim.id : null }
}

function ogrenciYayini(oda: Oda, o: Ogrenci): Yayin | null {
  return oda.kisiYayinlari.get(o.id) ?? (o.grup ? oda.grupYayinlari.get(o.grup) : undefined) ?? oda.herkes
}

function ogrenciYuzu(oda: Oda, o: Ogrenci): Yuz | null {
  return oda.kilit ? null : yayinCoz(oda, ogrenciYayini(oda, o))
}

function yayinOzeti(oda: Oda, y: Yayin): YayinOzeti {
  const k = y.kaynak
  if ('adim' in k) {
    const adim = oda.ders.adimlar[k.adim]
    return {
      id: y.id,
      etiket: adim ? `${k.adim + 1}. ${sahneBasligi(adim.ogrenci ?? sahneYuzu(adim))}` : '?',
      etkinlikId: adim && etkinlikSahnesi(adim) ? adim.id : null,
      adimNo: k.adim,
    }
  }
  return { id: y.id, etiket: `Anlık: ${sahneBasligi(k.sahne)}`, etkinlikId: k.etkinlikId, adimNo: null }
}

// Aşama: Cevaplanıyor → Sonuçlar (herkes görür, projeksiyona gelir) → Doğru cevap (cevaplar kapanır)
function asamaUygula(e: OdaEtkinlik, asama: Asama) {
  const onceki = e.asama
  e.asama = asama
  e.gosterildi = asama === 'aciklama'
  e.sahnede = asama !== 'cevap'
  e.sonucGoster = asama !== 'cevap' || !!turMantigi(e.sahne.tur).varsayilanSonucGoster
  // Sadece "Doğru cevap"ta cevaplar kapanır; Cevaplanıyor ve Sonuçlar'da açık.
  // Böylece "Doğru cevap"tan "Sonuçlar/Cevaplanıyor"a dönünce sayaç geri gelir.
  e.acik = asama !== 'aciklama'
  // "Cevaplanıyor"a ya da "Doğru cevap"tan "Sonuçlar"a geri dönünce süre baştan başlasın.
  if (asama === 'cevap' || (onceki === 'aciklama' && asama === 'sonuc')) e.baslangic = Date.now()
}

function puanEkle(oda: Oda, ogrenciId: string, n: number) {
  const o = oda.ogrenciler.get(ogrenciId)
  if (o && Number.isFinite(n)) o.puan = Math.round(o.puan + n)
}

// --- Durum anlık görüntüleri ---

function odaBilgisi(oda: Oda): OdaBilgisi {
  return {
    kod: oda.kod,
    dersId: oda.ders.id,
    dersAd: oda.ders.ad,
    duzen: oda.duzen,
    puanGoster: oda.puanGoster,
    katilimKapali: oda.katilimKapali,
    haritaAcik: oda.haritaAcik,
    adres: genelAdresAl() ?? ((useRuntimeConfig().public.siteUrl as string) || null),
    bolumler: oda.ders.bolumler,
  }
}

function adBul(oda: Oda) {
  return (id: string) => oda.ogrenciler.get(id)?.ad ?? '(ayrıldı)'
}

function etkinlikGorunumu(oda: Oda, e: OdaEtkinlik): EtkinlikGorunumu {
  const m = turMantigi(e.sahne.tur)
  const goster = e.sonucGoster || e.gosterildi
  return {
    id: e.id,
    acik: e.acik,
    gosterildi: e.gosterildi,
    sonucGoster: e.sonucGoster,
    sahnede: e.sahnede,
    asama: e.asama,
    baslangic: e.baslangic,
    sure: e.sahne.tur === 'soru' ? (e.sahne.sure ?? null) : null,
    katilan: e.cevaplar.size,
    ozet: goster && m.ozet ? m.ozet(e.sahne, e, { ad: adBul(oda) }) : null,
    aciklama: e.gosterildi && m.aciklama ? m.aciklama(e.sahne, e) : null,
  }
}

function ozelDurum(oda: Oda, e: OdaEtkinlik | undefined, ogrenciId?: string): OzelDurum | null {
  if (!e?.ozel) return null
  if (ogrenciId) return { ortak: e.ozel.ortak, kendi: e.ozel.kisisel.get(ogrenciId) ?? {} }
  return {
    ortak: e.ozel.ortak,
    kisiler: Object.fromEntries(
      [...oda.ogrenciler.values()].map(o => [o.id, { ad: o.ad, grup: o.grup, kendi: e.ozel!.kisisel.get(o.id) ?? {} }]),
    ),
  }
}

function siralamaHesapla(oda: Oda) {
  return [...oda.ogrenciler.values()].sort((a, b) => b.puan - a.puan || a.katilma - b.katilma)
}

function siraSatirlari(liste: Ogrenci[], adet: number): SiraSatiri[] {
  return liste.slice(0, adet).map(o => ({ ad: o.ad, puan: o.puan }))
}

interface Tur {
  sirali?: Ogrenci[]
}

function sirali(oda: Oda, t: Tur) {
  return (t.sirali ??= siralamaHesapla(oda))
}

function ogrenciDurumu(oda: Oda, o: Ogrenci, t: Tur): OgrenciDurumu {
  const ham = ogrenciYuzu(oda, o)
  const e = ham?.etkinlikId ? oda.etkinlikler.get(ham.etkinlikId) : undefined
  const c = e?.cevaplar.get(o.id)
  const siralamaVar = ham?.sahne.tur === 'siralama'
  const puanAcik = oda.puanGoster || siralamaVar
  const liste = puanAcik ? sirali(oda, t) : null
  return {
    rol: 'ogrenci',
    oda: odaBilgisi(oda),
    ben: {
      id: o.id,
      ad: o.ad,
      grup: o.grup,
      puan: puanAcik ? o.puan : null,
      sira: liste ? liste.indexOf(o) + 1 : null,
    },
    kilit: oda.kilit,
    yuz: ham && { ...ham, sahne: gizle(ham.sahne) },
    etkinlik: e
      ? {
          ...etkinlikGorunumu(oda, e),
          cevap: c?.veri ?? null,
          geriBildirim: turMantigi(e.sahne.tur).geriBildirim?.(e.sahne, e, c) ?? null,
        }
      : null,
    ozel: ozelDurum(oda, e, o.id),
    meme: null,
    siralama: siralamaVar && liste ? siraSatirlari(liste, (ham!.sahne as SahneOf<'siralama'>).adet ?? 10) : null,
  }
}

function cevrimiciSayisi(oda: Oda) {
  let n = 0
  for (const o of oda.ogrenciler.values()) if (o.baglanti > 0) n++
  return n
}

function sahneDurumu(oda: Oda, t: Tur): SahneDurumu {
  const ham = sahneYuzuAl(oda)
  const e = ham.etkinlikId ? oda.etkinlikler.get(ham.etkinlikId) : undefined
  return {
    rol: 'sahne',
    oda: odaBilgisi(oda),
    adimNo: oda.adimNo,
    adimSayisi: oda.ders.adimlar.length,
    bolumAd: oda.ders.adimlar[oda.adimNo]?.bolumAd ?? '',
    yuz: { ...ham, sahne: gizle(ham.sahne) },
    etkinlik: e ? etkinlikGorunumu(oda, e) : null,
    ozel: ozelDurum(oda, e),
    ogrenciSayisi: cevrimiciSayisi(oda),
    qr: oda.qr,
    meme: oda.meme,
    siralama:
      ham.sahne.tur === 'siralama' ? siraSatirlari(sirali(oda, t), (ham.sahne as SahneOf<'siralama'>).adet ?? 10) : null,
  }
}

function ogretmenDurumu(oda: Oda, t: Tur): OgretmenDurumu {
  const sahneYuz = sahneYuzuAl(oda)
  const aktif = new Set<string>()
  if (sahneYuz.etkinlikId) aktif.add(sahneYuz.etkinlikId)
  const ogrenciYuzleri = new Map<string, Yuz | null>()
  for (const o of oda.ogrenciler.values()) {
    const y = ogrenciYuzu(oda, o)
    ogrenciYuzleri.set(o.id, y)
    if (y?.etkinlikId) aktif.add(y.etkinlikId)
  }
  for (const y of [oda.herkes, ...oda.grupYayinlari.values(), ...oda.kisiYayinlari.values()]) {
    const c = yayinCoz(oda, y)
    if (c?.etkinlikId) aktif.add(c.etkinlikId)
  }

  const etkinlikler: Record<string, OgretmenEtkinlik> = {}
  const ozel: Record<string, OzelDurum> = {}
  for (const id of aktif) {
    const e = oda.etkinlikler.get(id)
    if (!e) continue
    const m = turMantigi(e.sahne.tur)
    etkinlikler[id] = {
      ...etkinlikGorunumu(oda, e),
      sahne: e.sahne,
      cevaplar: [...e.cevaplar].map(([ogrenciId, c], idx) => ({
        ogrenciId,
        ad: e.sahne.tur === 'acik-uclu' ? `Anonim #${idx + 1}` : adBul(oda)(ogrenciId),
        veri: c.veri,
        dogru: c.dogru,
        puan: c.puan,
        zaman: c.zaman,
      })),
      secili: [...e.secili],
      ozetTam: m.ozet ? m.ozet(e.sahne, e, { ad: adBul(oda) }) : null,
    }
    const oz = ozelDurum(oda, e)
    if (oz) ozel[id] = oz
  }

  const yayinlar: OgretmenDurumu['yayinlar'] = {
    herkes: oda.herkes && yayinOzeti(oda, oda.herkes),
    gruplar: Object.fromEntries([...oda.grupYayinlari].map(([g, y]) => [g, yayinOzeti(oda, y)])),
    kisiler: Object.fromEntries([...oda.kisiYayinlari].map(([k, y]) => [k, yayinOzeti(oda, y)])),
  }

  return {
    rol: 'ogretmen',
    oda: odaBilgisi(oda),
    adimNo: oda.adimNo,
    sahneYuzu: sahneYuz,
    sahneOzel: !!oda.sahneOzel,
    yayinlar,
    ogrenciler: [...oda.ogrenciler.values()]
      .sort((a, b) => a.katilma - b.katilma)
      .map(o => {
        const y = ogrenciYuzleri.get(o.id)
        return {
          id: o.id,
          ad: o.ad,
          grup: o.grup,
          cevrimici: o.baglanti > 0,
          puan: o.puan,
          yayinId: y?.id ?? null,
          cevapladi: !!(y?.etkinlikId && oda.etkinlikler.get(y.etkinlikId)?.cevaplar.has(o.id)),
        }
      }),
    gruplar: oda.gruplar,
    etkinlikler,
    ozel,
    kilit: oda.kilit,
    qr: oda.qr,
    meme: oda.meme,
    siralama: siraSatirlari(sirali(oda, t), 10),
    ogrenciYuzu: oda.kilit ? null : yayinCoz(oda, oda.herkes),
    farkliSayisi: [...oda.ogrenciler.values()].filter(o => ogrenciYayini(oda, o) !== oda.herkes).length,
    sahneSayisi: [...oda.esler].filter(e => e.rol === 'sahne').length,
  }
}

// --- Yayınlama ---

export function kirlet(oda: Oda) {
  oda.sonHareket = Date.now()
  if (oda.zamanlayici) return
  oda.zamanlayici = setTimeout(() => {
    oda.zamanlayici = null
    yayinla(oda)
  }, 40)
}

export function tumOdalariKirlet() {
  for (const oda of odalar.values()) kirlet(oda)
}

function yayinla(oda: Oda) {
  const t: Tur = {}
  let ogretmen: string | undefined
  let sahne: string | undefined
  const ogrenciler = new Map<string, string>()
  for (const es of oda.esler) {
    let metin: string
    if (es.rol === 'ogretmen') {
      metin = ogretmen ??= JSON.stringify({ t: 'durum', d: ogretmenDurumu(oda, t) })
    } else if (es.rol === 'sahne') {
      metin = sahne ??= JSON.stringify({ t: 'durum', d: sahneDurumu(oda, t) })
    } else {
      const o = oda.ogrenciler.get(es.ogrenciId!)
      if (!o) continue
      let m = ogrenciler.get(o.id)
      if (!m) {
        m = JSON.stringify({ t: 'durum', d: ogrenciDurumu(oda, o, t) })
        ogrenciler.set(o.id, m)
      }
      metin = m
    }
    if (metin !== es.son) {
      es.son = metin
      es.peer.send(metin)
    }
  }
}

function gonder(es: Es, mesaj: object) {
  es.peer.send(JSON.stringify(mesaj))
}

function ogretmenlereGonder(oda: Oda, mesaj: object) {
  const m = JSON.stringify(mesaj)
  for (const es of oda.esler) if (es.rol === 'ogretmen') es.peer.send(m)
}

// --- Bağlantılar ---

export function esEkle(peer: Peer, rol: Rol, oda: Oda, ogrenciId?: string): Es {
  const es: Es = { peer, rol, oda, ogrenciId, son: '', kova: 60, kovaZaman: Date.now() }
  oda.esler.add(es)
  gonder(es, { t: 'saat', simdi: Date.now() })
  if (ogrenciId) {
    const o = oda.ogrenciler.get(ogrenciId)
    if (o) o.baglanti++
  }
  if (rol === 'ogretmen') gonder(es, { t: 'ders', d: oda.ders })
  kirlet(oda)
  return es
}

export function esKaldir(es: Es) {
  const { oda } = es
  if (!oda.esler.delete(es)) return
  if (es.ogrenciId) {
    const o = oda.ogrenciler.get(es.ogrenciId)
    if (o) o.baglanti = Math.max(0, o.baglanti - 1)
  }
  kirlet(oda)
}

function kovadanAl(es: Es) {
  // Saniyede ~15 mesaj (öğretmen ~40), kısa patlamalara izin verir
  const simdi = Date.now()
  const hiz = es.rol === 'ogrenci' ? 15 : 40
  es.kova = Math.min(60, es.kova + ((simdi - es.kovaZaman) / 1000) * hiz)
  es.kovaZaman = simdi
  if (es.kova < 1) return false
  es.kova--
  return true
}

export async function mesajIsle(es: Es, m: IstemciMesaji) {
  if (!kovadanAl(es)) return
  const { oda } = es
  if (!odalar.has(oda.kod)) return
  switch (m.t) {
    case 'nabiz':
      return
    case 'cevap':
      if (es.rol === 'ogrenci' && typeof m.etkinlikId === 'string') cevapAl(oda, es, m.etkinlikId, m.veri)
      return
    case 'ozel':
      if (typeof m.etkinlikId === 'string') ozelIslem(oda, es, m)
      return
    case 'komut':
      if (es.rol === 'ogrenci' || !nesneMi(m.k)) return
      try {
        const hata = await komutUygula(oda, m.k)
        if (hata) gonder(es, { t: 'hata', mesaj: hata })
      } catch (e: any) {
        gonder(es, { t: 'hata', mesaj: e?.message ?? String(e) })
      }
  }
}

// --- Cevaplar ---

function cevapAl(oda: Oda, es: Es, etkinlikId: string, veri: unknown) {
  const o = oda.ogrenciler.get(es.ogrenciId!)
  const e = oda.etkinlikler.get(etkinlikId)
  if (!o || !e) return
  // Sadece şu an kendisine gösterilen etkinliğe cevap verilebilir
  if (ogrenciYuzu(oda, o)?.etkinlikId !== etkinlikId) return gonder(es, { t: 'hata', mesaj: 'Bu soru artık açık değil' })
  if (!e.acik) return gonder(es, { t: 'hata', mesaj: 'Cevaplar kapandı' })
  if (JSON.stringify(veri ?? null).length > 4000) return gonder(es, { t: 'hata', mesaj: 'Cevap çok uzun' })
  const m = turMantigi(e.sahne.tur)
  if (!m.cevap) return
  const onceki = e.cevaplar.get(o.id)
  const sonuc = m.cevap({ s: e.sahne, e, ogrenciId: o.id, veri, simdi: Date.now(), onceki })
  if ('hata' in sonuc) {
    gonder(es, { t: 'hata', mesaj: sonuc.hata })
    kirlet(oda)
    return
  }
  e.cevaplar.set(o.id, sonuc.cevap)
  puanEkle(oda, o.id, sonuc.cevap.puan - (onceki?.puan ?? 0))
  kirlet(oda)
}

// --- Özel sahneler ---

function ozelBaglam(oda: Oda, e: OdaEtkinlik) {
  const oz = e.ozel!
  const s = e.sahne as SahneOf<'ozel'>
  return {
    ayar: s.ayar ?? {},
    get gizli() {
      return oz.gizli
    },
    set gizli(v: Record<string, unknown>) {
      oz.gizli = v
    },
    get ortak() {
      return oz.ortak
    },
    set ortak(v: Record<string, unknown>) {
      oz.ortak = v
    },
    kisisel(id: string) {
      let k = oz.kisisel.get(id)
      if (!k) oz.kisisel.set(id, (k = {}))
      return k
    },
    ogrenciler: () =>
      [...oda.ogrenciler.values()].map(o => ({
        id: o.id,
        ad: o.ad,
        grup: o.grup,
        cevrimici: o.baglanti > 0,
        puan: o.puan,
      })),
    gonder: (hedef: OzelHedef, veri: unknown) => olayGonder(oda, e.id, hedef, veri, { rol: 'ogretmen', ad: 'sunucu' }),
    puan: (id: string, n: number) => {
      const tam = Math.round(n)
      if (!Number.isFinite(tam)) return
      oz.puanlar.set(id, (oz.puanlar.get(id) ?? 0) + tam)
      puanEkle(oda, id, tam)
    },
    grupAta: (id: string, grup: string | null) => {
      const o = oda.ogrenciler.get(id)
      if (!o) return
      const temiz = grup ? adTemizle(grup, 30) : null
      if (temiz && !oda.gruplar.includes(temiz)) oda.gruplar.push(temiz)
      o.grup = temiz
    },
    simdi: () => Date.now(),
    // Zamanlayıcı gibi mesaj dışı değişikliklerden sonra ekranları güncellemek için
    yenile: () => kirlet(oda),
  }
}

function ozelCalistir(oda: Oda, e: OdaEtkinlik, is: (modul: OzelModul, ctx: ReturnType<typeof ozelBaglam>) => void) {
  const s = e.sahne as SahneOf<'ozel'>
  const modul = oda.moduller.get(s.ad)
  if (!modul) return false
  try {
    is(modul, ozelBaglam(oda, e))
  } catch (err: any) {
    console.error(`[özel sahne ${s.ad}]`, err)
    ogretmenlereGonder(oda, { t: 'hata', mesaj: `Özel sahne "${s.ad}" hata verdi: ${err?.message ?? err}` })
  }
  return true
}

function ozelDurdur(e: OdaEtkinlik) {
  if (e.ozel?.gizli?.dongu) {
    clearInterval(e.ozel.gizli.dongu as any)
    delete e.ozel.gizli.dongu
  }
}

function ozelBaslat(oda: Oda, e: OdaEtkinlik) {
  ozelDurdur(e)
  const s = e.sahne as SahneOf<'ozel'>
  e.ozel = { ortak: {}, kisisel: new Map(), gizli: structuredClone(s.gizli ?? {}), puanlar: new Map() }
  ozelCalistir(oda, e, (m, ctx) => m.baslat?.(ctx))
}

function kimdenAl(oda: Oda, es: Es): Kimden {
  if (es.rol !== 'ogrenci') return { rol: es.rol }
  const o = oda.ogrenciler.get(es.ogrenciId!)
  return { rol: 'ogrenci', id: o?.id, ad: o?.ad, grup: o?.grup ?? null }
}

function olayGonder(oda: Oda, etkinlikId: string, hedef: OzelHedef, veri: unknown, kimden: Kimden, haric?: Es) {
  const metin = JSON.stringify({ t: 'olay', etkinlikId, veri, kimden })
  for (const es of oda.esler) {
    if (es === haric) continue
    let uygun = false
    if (hedef === 'herkes') uygun = true
    else if (hedef === 'ogretmen') uygun = es.rol !== 'ogrenci'
    else if (nesneMi(hedef) && es.ogrenciId) {
      if ('kisi' in hedef) uygun = es.ogrenciId === hedef.kisi
      else if ('grup' in hedef) uygun = oda.ogrenciler.get(es.ogrenciId)?.grup === hedef.grup
    }
    if (uygun) es.peer.send(metin)
  }
}

function ozelIslem(oda: Oda, es: Es, m: Extract<IstemciMesaji, { t: 'ozel' }>) {
  const e = oda.etkinlikler.get(m.etkinlikId)
  if (!e?.ozel || e.sahne.tur !== 'ozel') return
  const s = e.sahne
  if (es.rol === 'ogrenci') {
    const o = oda.ogrenciler.get(es.ogrenciId!)
    if (!o || ogrenciYuzu(oda, o)?.etkinlikId !== e.id) return
  }
  if (JSON.stringify(m.veri ?? null).length > 32_000) return gonder(es, { t: 'hata', mesaj: 'Mesaj çok büyük' })
  const modul = oda.moduller.get(s.ad)
  const kimden = kimdenAl(oda, es)

  switch (m.islem) {
    case 'gonder': {
      if (modul?.mesaj) {
        ozelCalistir(oda, e, (md, ctx) => md.mesaj!(ctx, m.veri, kimden, m.hedef))
      } else {
        let hedef: OzelHedef = m.hedef ?? (es.rol === 'ogrenci' ? 'ogretmen' : 'herkes')
        if (es.rol === 'ogrenci' && !s.ogrenciYayini) hedef = 'ogretmen'
        olayGonder(oda, e.id, hedef, m.veri, kimden, es)
      }
      break
    }
    case 'kaydet': {
      if (es.rol !== 'ogrenci') break
      if (modul?.kaydet) ozelCalistir(oda, e, (md, ctx) => md.kaydet!(ctx, m.veri, kimden))
      else if (nesneMi(m.veri)) {
        const k = e.ozel.kisisel.get(es.ogrenciId!) ?? {}
        e.ozel.kisisel.set(es.ogrenciId!, { ...k, ...m.veri })
      }
      break
    }
    case 'ortak': {
      if (es.rol !== 'ogrenci' && nesneMi(m.veri)) e.ozel.ortak = { ...e.ozel.ortak, ...m.veri }
      break
    }
    case 'puan': {
      const n = Math.round(Number(m.veri))
      if (!Number.isFinite(n)) break
      if (es.rol === 'ogrenci') {
        // Sunucu modülü yoksa öğrencinin bildirdiği puan "puan" alanıyla sınırlanır
        if (modul || !s.puan || n <= 0) break
        const once = e.ozel.puanlar.get(es.ogrenciId!) ?? 0
        const ek = Math.min(n, s.puan - once)
        if (ek > 0) {
          e.ozel.puanlar.set(es.ogrenciId!, once + ek)
          puanEkle(oda, es.ogrenciId!, ek)
        }
      } else if (typeof m.kime === 'string') {
        puanEkle(oda, m.kime, n)
      }
      break
    }
  }
  kirlet(oda)
}

// --- Öğretmen komutları ---

function ogrenciAt(oda: Oda, id: string) {
  // Özel sahnelere öğrencinin ayrıldığını bildir, kişisel kayıt ve puanını temizle
  for (const e of oda.etkinlikler.values()) {
    if (!e.ozel) continue
    e.ozel.kisisel.delete(id)
    e.ozel.puanlar.delete(id)
    ozelCalistir(oda, e, (m, ctx) => m.ayrildi?.(ctx, id))
  }
  oda.ogrenciler.delete(id)
  oda.kisiYayinlari.delete(id)
  for (const es of [...oda.esler]) {
    if (es.ogrenciId === id) {
      gonder(es, { t: 'atildin' })
      oda.esler.delete(es)
      es.peer.close(1000, 'atildin')
    }
  }
}

async function komutUygula(oda: Oda, k: OgretmenKomutu): Promise<string | void> {
  switch (k.ad) {
    case 'adim':
      adimaGit(oda, k.no, k.hedef)
      break
    case 'ileri':
      adimaGit(oda, oda.adimNo + 1)
      break
    case 'geri':
      adimaGit(oda, oda.adimNo - 1)
      break
    case 'anlik': {
      const sonuc = sahneSemasi.safeParse(k.sahne)
      if (!sonuc.success) return `Anlık içerik geçersiz: ${sonuc.error.issues[0]?.message}`
      const sahne = sahneHazirla(oda.ders.id, sonuc.data)
      const id = `anlik-${++oda.anlikSayac}`
      const etkinlikId = etkilesimliMi(sahne) ? id : null
      if (etkinlikId) etkinlikHazirla(oda, etkinlikId, sahne)
      const yayin: Yayin = { id, kaynak: { sahne, etkinlikId } }
      hedefle(oda, yayin, k.hedef)
      if (k.sahneyeDe) oda.sahneOzel = yayin
      break
    }
    case 'sahneyiTemizle':
      oda.sahneOzel = null
      break
    case 'hedefleriTemizle':
      oda.grupYayinlari.clear()
      oda.kisiYayinlari.clear()
      break
    case 'kilit':
      oda.kilit = !!k.acik
      break
    case 'katilim':
      oda.katilimKapali = !k.acik
      break
    case 'duzen':
      if (!['sunum', 'ortak-ekran', 'ayri-ekranlar'].includes(k.duzen)) return 'Geçersiz düzen'
      oda.duzen = k.duzen
      break
    case 'puanGoster':
      oda.puanGoster = !!k.acik
      break
    case 'etkinlik': {
      const e = oda.etkinlikler.get(k.id)
      if (!e) return 'Etkinlik bulunamadı'
      if (k.sifirla) {
        for (const [id, c] of e.cevaplar) puanEkle(oda, id, -c.puan)
        if (e.ozel) for (const [id, p] of e.ozel.puanlar) puanEkle(oda, id, -p)
        e.cevaplar.clear()
        e.secili.clear()
        e.ek = {}
        e.baslangic = Date.now()
        asamaUygula(e, 'cevap')
        if (e.sahne.tur === 'ozel') ozelBaslat(oda, e)
      }
      if (k.asama && ['cevap', 'sonuc', 'aciklama'].includes(k.asama)) asamaUygula(e, k.asama)
      if (k.acik !== undefined) e.acik = !!k.acik
      if (k.goster !== undefined) e.gosterildi = !!k.goster
      if (k.sonucGoster !== undefined) e.sonucGoster = !!k.sonucGoster
      if (k.sahnede !== undefined) e.sahnede = !!k.sahnede
      break
    }
    case 'sec': {
      const e = oda.etkinlikler.get(k.id)
      if (!e) return
      if (e.secili.has(k.ogrenciId)) e.secili.delete(k.ogrenciId)
      else e.secili.add(k.ogrenciId)
      // Bir cevap seçilince hemen projeksiyonda görünsün: hâlâ "Cevaplanıyor"daysa "Sonuçlar"a al.
      if (e.secili.size && e.asama === 'cevap') asamaUygula(e, 'sonuc')
      break
    }
    case 'grupla': {
      const sayi = Math.min(Math.max(Math.trunc(k.sayi) || 2, 2), 20)
      oda.gruplar = Array.from({ length: sayi }, (_, i) => `Grup ${i + 1}`)
      karistir([...oda.ogrenciler.values()]).forEach((o, i) => (o.grup = oda.gruplar[i % sayi]!))
      oda.grupYayinlari.clear()
      break
    }
    case 'grupAta': {
      const o = oda.ogrenciler.get(k.ogrenciId)
      if (!o) return
      const grup = k.grup ? adTemizle(k.grup, 30) : null
      if (grup && !oda.gruplar.includes(grup)) oda.gruplar.push(grup)
      o.grup = grup
      break
    }
    case 'gruplariSil':
      oda.gruplar = []
      oda.grupYayinlari.clear()
      for (const o of oda.ogrenciler.values()) o.grup = null
      break
    case 'adDegistir': {
      const o = oda.ogrenciler.get(k.ogrenciId)
      const ad = adTemizle(k.yeniAd)
      if (o && ad) o.ad = ad
      break
    }
    case 'at':
      ogrenciAt(oda, k.ogrenciId)
      break
    case 'puanVer':
      puanEkle(oda, k.ogrenciId, Number(k.puan))
      break
    case 'puanlariSifirla':
      for (const o of oda.ogrenciler.values()) o.puan = 0
      break
    case 'meme': {
      if (oda.meme) {
        oda.meme = null
        break
      }
      const liste = await memeleriListele()
      if (!liste.length) return 'Meme yok: dersler/_memeler klasörüne video ya da görsel koy'
      const adaylar = liste.length > 1 ? liste.filter(d => d !== oda.sonMeme) : liste
      const dosya = adaylar[randomInt(adaylar.length)]!
      oda.sonMeme = dosya
      oda.meme = { id: ++oda.memeSayac, dosya, hedef: 'sahne' }
      break
    }
    case 'memeKapat':
      oda.meme = null
      break
    case 'qr':
      oda.qr = !!k.acik
      break
    case 'harita':
      oda.haritaAcik = !!k.acik
      break
    case 'ozelKomut': {
      const e = oda.etkinlikler.get(k.etkinlikId)
      if (!e?.ozel) return 'Özel sahne bulunamadı'
      ozelCalistir(oda, e, (m, ctx) => m.komut?.(ctx, k.komut, k.veri))
      const metin = JSON.stringify({ t: 'ozelKomut', etkinlikId: e.id, komut: k.komut, veri: k.veri })
      for (const es of oda.esler) es.peer.send(metin)
      break
    }
    case 'dersYenile': {
      const ders = await dersAl(oda.ders.id, true)
      oda.moduller = await ozelModulleriYukle(ders)
      oda.ders = ders
      oda.adimNo = Math.min(oda.adimNo, ders.adimlar.length - 1)
      for (const a of ders.adimlar) {
        const e = oda.etkinlikler.get(a.id)
        const s = etkinlikSahnesi(a)
        if (e && s && s.tur === e.sahne.tur) e.sahne = s
      }
      ogretmenlereGonder(oda, { t: 'ders', d: ders })
      break
    }
    case 'kapat':
      odaKapat(oda)
      return
    default:
      return 'Bilinmeyen komut'
  }
  kirlet(oda)
}

// --- Dışa aktarma ---

export function odaSonuclari(oda: Oda) {
  return {
    ders: oda.ders.ad,
    kod: oda.kod,
    tarih: new Date().toISOString(),
    ogrenciler: siralamaHesapla(oda).map(o => ({ ad: o.ad, grup: o.grup, puan: o.puan })),
    etkinlikler: [...oda.etkinlikler.values()].map(e => ({
      id: e.id,
      tur: e.sahne.tur,
      baslik: sahneBasligi(e.sahne),
      cevaplar: [...e.cevaplar].map(([id, c]) => ({
        ad: oda.ogrenciler.get(id)?.ad ?? '(ayrıldı)',
        cevap: c.veri,
        dogru: c.dogru,
        puan: c.puan,
      })),
      ozel: e.ozel ? { ortak: e.ozel.ortak } : undefined,
    })),
  }
}

// Uzun süre kimsenin bağlı olmadığı odaları temizle
export function eskiOdalariTemizle() {
  const sinir = Date.now() - 6 * 60 * 60 * 1000
  for (const oda of odalar.values()) if (oda.esler.size === 0 && oda.sonHareket < sinir) odaKapat(oda)
}
