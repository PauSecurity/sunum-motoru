import type { Sahne, SahneOf, SahneTuru } from '#shared/ders'

// Hazır etkileşim türlerinin sunucu mantığı: cevabı doğrular, puanlar, sonuçları toplar
// ve doğru cevap gibi gizli alanları öğrenciye gitmeden ayıklar.

export interface Cevap {
  veri: unknown
  zaman: number
  puan: number
  dogru: boolean | null
  ek?: Record<string, any>
}

export type Asama = 'cevap' | 'sonuc' | 'aciklama'

export interface Etkinlik {
  id: string
  sahne: Sahne
  baslangic: number
  acik: boolean
  gosterildi: boolean
  sonucGoster: boolean
  // Projeksiyonda adımın slaytı yerine bu etkinlik gösterilsin mi
  sahnede: boolean
  // Öğretmenin seçtiği aşama; yukarıdaki bayrakları birlikte ayarlar
  asama: Asama
  cevaplar: Map<string, Cevap>
  secili: Set<string>
  // Türe özel ek durum (ör. bayrağı çözenlerin sırası)
  ek: Record<string, any>
}

export interface CevapBaglami<S> {
  s: S
  e: Etkinlik
  ogrenciId: string
  veri: unknown
  simdi: number
  onceki?: Cevap
}

export type CevapSonucu = { hata: string } | { cevap: Cevap }

export interface OzetBaglami {
  ad: (ogrenciId: string) => string
}

interface TurMantigi<S> {
  gizle?: (s: S) => Sahne
  cevap?: (c: CevapBaglami<S>) => CevapSonucu
  ozet?: (s: S, e: Etkinlik, b: OzetBaglami) => unknown
  aciklama?: (s: S, e: Etkinlik) => unknown
  geriBildirim?: (s: S, e: Etkinlik, c: Cevap | undefined) => unknown
  varsayilanSonucGoster?: boolean
}

type Kayit = { [T in SahneTuru]?: TurMantigi<SahneOf<T>> }

const tamSayiMi = (v: unknown, ust: number): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < ust

function kes(s: string, uzunluk: number) {
  // Kontrol, sıfır genişlikli ve yön değiştiren karakterleri at
  return s.replace(/[\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').trim().slice(0, uzunluk)
}

function sayilar(adet: number, e: Etkinlik) {
  const dizi = Array.from({ length: adet }, () => 0)
  for (const c of e.cevaplar.values()) {
    for (const i of Array.isArray(c.veri) ? c.veri : [c.veri]) {
      if (typeof i === 'number' && i < adet) dizi[i]!++
    }
  }
  return { sayilar: dizi, toplam: e.cevaplar.size }
}

function icinde(t: { x: number; y: number }, b: SahneOf<'isaretle'>['bolgeler'][number]) {
  return t.x >= b.x && t.x <= b.x + b.gen && t.y >= b.y && t.y <= b.y + b.yuk
}

export const turler: Kayit = {
  anket: {
    cevap({ s, veri }) {
      if (s.coklu) {
        if (!Array.isArray(veri) || !veri.length || !veri.every(v => tamSayiMi(v, s.secenekler.length)))
          return { hata: 'Geçersiz seçim' }
        return { cevap: { veri: [...new Set(veri as number[])], zaman: Date.now(), puan: 0, dogru: null } }
      }
      if (!tamSayiMi(veri, s.secenekler.length)) return { hata: 'Geçersiz seçim' }
      return { cevap: { veri, zaman: Date.now(), puan: 0, dogru: null } }
    },
    ozet: (s, e) => sayilar(s.secenekler.length, e),
  },

  soru: {
    gizle: ({ dogru, ...s }) =>
      ({ ...s, ...(Array.isArray(dogru) && dogru.length > 1 ? { coklu: true } : {}) }) as Sahne,
    cevap({ s, e, veri, simdi, onceki }) {
      if (onceki) return { hata: 'Cevabın zaten alındı' }
      const gecen = (simdi - e.baslangic) / 1000
      if (s.sure && gecen > s.sure + 1) return { hata: 'Süre doldu' }

      const dogrular = (Array.isArray(s.dogru) ? s.dogru : [s.dogru]).slice().sort((a, b) => a - b)
      const cokluMu = !!s.coklu || (Array.isArray(s.dogru) && s.dogru.length > 1)
      let dogru = false
      let temizVeri: number | number[]

      if (cokluMu) {
        if (!Array.isArray(veri) || !veri.length || !veri.every(v => tamSayiMi(v, s.secenekler.length))) {
          if (tamSayiMi(veri, s.secenekler.length)) {
            temizVeri = [veri]
          } else {
            return { hata: 'Geçersiz seçim' }
          }
        } else {
          temizVeri = [...new Set(veri as number[])].sort((a, b) => a - b)
        }

        const secilenDizi = Array.isArray(temizVeri) ? temizVeri : [temizVeri]
        dogru =
          secilenDizi.length === dogrular.length &&
          secilenDizi.every((val, idx) => val === dogrular[idx])
      } else {
        if (!tamSayiMi(veri, s.secenekler.length)) return { hata: 'Geçersiz seçim' }
        temizVeri = veri
        dogru = dogrular.includes(veri)
      }

      const carpan = s.sure ? Math.max(0.5, 1 - (0.5 * gecen) / s.sure) : 1
      const puan = dogru && s.puan ? Math.round(s.puan * carpan) : 0
      return { cevap: { veri: temizVeri, zaman: simdi, puan, dogru } }
    },
    ozet: (s, e) => sayilar(s.secenekler.length, e),
    aciklama: s => ({ dogru: Array.isArray(s.dogru) ? s.dogru : [s.dogru] }),
    geriBildirim: (_s, e, c) => (c && e.gosterildi ? { dogru: c.dogru, puan: c.puan } : null),
  },

  'acik-uclu': {
    cevap({ s, veri, simdi }) {
      if (typeof veri !== 'string') return { hata: 'Geçersiz cevap' }
      const metin = kes(veri, s.uzunluk ?? 280)
      if (!metin) return { hata: 'Boş cevap gönderilemez' }
      return { cevap: { veri: metin, zaman: simdi, puan: 0, dogru: null } }
    },
    ozet: (_s, e) => {
      // Öğretmen özel olarak bazı cevapları seçtiyse onları, seçmediyse tüm cevapları anonim göster
      const kaynak = e.secili.size
        ? [...e.secili].map(id => e.cevaplar.get(id)).filter(Boolean)
        : [...e.cevaplar.values()].sort((a, b) => b.zaman - a.zaman)
      return {
        sayi: e.cevaplar.size,
        secili: kaynak.map(c => c!.veri).filter(Boolean),
      }
    },
  },

  'kelime-bulutu': {
    cevap({ s, veri, simdi }) {
      const liste = (Array.isArray(veri) ? veri : [veri]).filter((v): v is string => typeof v === 'string')
      const kelimeler = [
        ...new Set(liste.map(k => kes(k, 30).replace(/\s+/g, ' ').toLocaleLowerCase('tr')).filter(Boolean)),
      ].slice(0, s.enFazla ?? 3)
      if (!kelimeler.length) return { hata: 'En az bir kelime yaz' }
      return { cevap: { veri: kelimeler, zaman: simdi, puan: 0, dogru: null } }
    },
    ozet(_s, e) {
      const say = new Map<string, number>()
      for (const c of e.cevaplar.values()) for (const k of c.veri as string[]) say.set(k, (say.get(k) ?? 0) + 1)
      return {
        kelimeler: [...say].sort((a, b) => b[1] - a[1]).slice(0, 80).map(([k, n]) => ({ k, n })),
        toplam: e.cevaplar.size,
      }
    },
    varsayilanSonucGoster: true,
  },

  bayrak: {
    gizle: ({ cevap: _, ...s }) => s as Sahne,
    cevap({ s, e, ogrenciId, veri, simdi, onceki }) {
      if (onceki?.dogru) return { hata: 'Bunu zaten çözdün' }
      const son = (e.ek.son ??= new Map<string, number>()) as Map<string, number>
      if (simdi - (son.get(ogrenciId) ?? 0) < 1500) return { hata: 'Yavaş: 1,5 saniyede bir deneyebilirsin' }
      son.set(ogrenciId, simdi)
      if (typeof veri !== 'string') return { hata: 'Geçersiz cevap' }
      const norm = (v: string) => (s.buyukKucuk ? v.trim() : v.trim().toLocaleLowerCase('tr'))
      const deneme = kes(veri, 200)
      const dogru = (Array.isArray(s.cevap) ? s.cevap : [s.cevap]).some(c => norm(c) === norm(deneme))
      const ek: Record<string, any> = { deneme: ((onceki?.ek?.deneme as number) ?? 0) + 1 }
      let puan = 0
      if (dogru) {
        const cozenler = (e.ek.cozenler ??= []) as string[]
        cozenler.push(ogrenciId)
        ek.sira = cozenler.length
        if (s.puan) puan = Math.round(s.puan * Math.max(0.5, 1 - 0.1 * (cozenler.length - 1)))
      }
      return { cevap: { veri: deneme, zaman: simdi, puan, dogru, ek } }
    },
    ozet: (_s, e, b) => ({
      cozenler: ((e.ek.cozenler ?? []) as string[]).map((id, i) => ({ ad: b.ad(id), sira: i + 1 })),
      deneyen: e.cevaplar.size,
    }),
    aciklama: s => ({ cevap: Array.isArray(s.cevap) ? s.cevap[0] : s.cevap }),
    geriBildirim: (_s, _e, c) => (c ? { dogru: c.dogru, sira: c.ek?.sira ?? null, deneme: c.ek?.deneme ?? 0 } : null),
    varsayilanSonucGoster: true,
  },

  isaretle: {
    gizle: ({ bolgeler, ...s }) => ({ ...s, bolgeSayisi: bolgeler.length }) as unknown as Sahne,
    cevap({ s, veri, simdi, onceki }) {
      if (onceki) return { hata: 'Zaten gönderdin' }
      const ust = s.enFazla ?? s.bolgeler.length + 3
      if (!Array.isArray(veri) || !veri.length || veri.length > ust) return { hata: `En fazla ${ust} işaret` }
      const tiklar = veri.map(v => ({ x: Number(v?.x), y: Number(v?.y) }))
      if (tiklar.some(t => !(t.x >= 0 && t.x <= 100 && t.y >= 0 && t.y <= 100))) return { hata: 'Geçersiz işaret' }
      const isabet = tiklar.map(t => s.bolgeler.some(b => icinde(t, b)))
      const bulunan = s.bolgeler.filter(b => tiklar.some(t => icinde(t, b))).length
      const yanlis = isabet.filter(i => !i).length
      const oran = Math.max(0, (bulunan - 0.5 * yanlis) / s.bolgeler.length)
      const puan = s.puan ? Math.round(s.puan * oran) : 0
      const dogru = bulunan === s.bolgeler.length && yanlis === 0
      return { cevap: { veri: tiklar, zaman: simdi, puan, dogru, ek: { bulunan, isabet } } }
    },
    ozet: (_s, e) => ({
      tiklar: [...e.cevaplar.values()].flatMap(c => c.veri as { x: number; y: number }[]).slice(0, 800),
      gonderen: e.cevaplar.size,
    }),
    aciklama: s => ({ bolgeler: s.bolgeler }),
    geriBildirim: (s, e, c) =>
      c
        ? {
            bulunan: c.ek?.bulunan ?? 0,
            toplam: s.bolgeler.length,
            puan: c.puan,
            isabet: e.gosterildi ? c.ek?.isabet : null,
          }
        : null,
  },

  ozel: {
    gizle: ({ gizli: _, ...s }) => s as Sahne,
  },
}

export function turMantigi(tur: SahneTuru): TurMantigi<any> {
  return (turler[tur] ?? {}) as TurMantigi<any>
}

export function gizle(s: Sahne): Sahne {
  return turMantigi(s.tur).gizle?.(s) ?? s
}
