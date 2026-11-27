import { z } from 'zod'

// Ders dosyalarının (dersler/<ders>/ders.yaml) şeması. Sunucu dosyayı bununla doğrular,
// istemci yalnızca tipleri kullanır.

z.config(z.locales.tr())

// YAML'da 12345678 ya da 2024 gibi değerler sayı okunur; metin alanlarında yazıya çevrilir.
const yazi = z
  .union([z.string(), z.number()])
  .transform(v => String(v))
  .pipe(z.string().min(1))
const pozitif = z.number().positive()

const bolge = z.strictObject({
  // Görsel üzerinde yüzde cinsinden: sol üst köşe, genişlik, yükseklik
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  gen: z.number().positive().max(100),
  yuk: z.number().positive().max(100),
  aciklama: z.string().optional(),
})

const panelDugmesi = z.strictObject({
  ad: yazi,
  komut: yazi,
  veri: z.unknown().optional(),
})

// Liste maddesi: düz metin ya da tıklanınca altında açıklama açılan başlık.
export const listeMaddesi = z.union([yazi, z.strictObject({ baslik: yazi, metin: yazi })])
export type ListeMaddesi = z.infer<typeof listeMaddesi>

// Maddeyi her zaman { baslik, metin? } biçimine getirir (string ise metin yok).
export function maddeNesnesi(m: ListeMaddesi): { baslik: string; metin?: string } {
  return typeof m === 'string' ? { baslik: m } : m
}

// Akış adımı: hikaye/senaryo veya süreç anlatımı için numaralı/vurgulu adım kartı.
export const akisAdimi = z.strictObject({
  baslik: yazi,
  metin: z.string().optional(),
  etiket: z.string().optional(),
  vurgu: z.enum(['normal', 'saldiri', 'savunma', 'uyari']).optional(),
})
export type AkisAdimi = z.infer<typeof akisAdimi>

// Bilgi kartı: saldırı, savunma, gerçek vaka veya altın kural anlatımı için açık kart.
export const bilgiKarti = z.strictObject({
  etiket: z.string().optional(),
  baslik: yazi,
  metin: yazi,
  kod: z.string().optional(),
  renk: z.enum(['saldiri', 'savunma', 'vaka', 'kural', 'bilgi']).optional(),
})
export type BilgiKarti = z.infer<typeof bilgiKarti>

export const sahneSemasi = z.discriminatedUnion('tur', [
  // Sunum
  z.strictObject({ tur: z.literal('kapak'), baslik: yazi, alt: z.string().optional() }),
  z.strictObject({ tur: z.literal('baslik'), baslik: yazi, alt: z.string().optional() }),
  z.strictObject({ tur: z.literal('liste'), baslik: yazi, maddeler: z.array(listeMaddesi).min(1) }),
  z.strictObject({
    tur: z.literal('akis'),
    baslik: yazi,
    alt: z.string().optional(),
    ozet: z.string().optional(),
    adimlar: z.array(akisAdimi).min(1),
    altNot: z.string().optional(),
  }),
  z.strictObject({
    tur: z.literal('kartlar'),
    baslik: yazi,
    alt: z.string().optional(),
    kartlar: z.array(bilgiKarti).min(1),
    altNot: z.string().optional(),
  }),
  z.strictObject({ tur: z.literal('soru-metni'), metin: yazi }),
  z.strictObject({ tur: z.literal('bolum'), baslik: yazi, sira: z.number().int().optional() }),
  z.strictObject({ tur: z.literal('bolumler'), baslik: z.string().optional() }),
  z.strictObject({ tur: z.literal('metin'), baslik: z.string().optional(), metin: yazi }),
  z.strictObject({ tur: z.literal('gorsel'), src: yazi, baslik: z.string().optional() }),
  z.strictObject({
    tur: z.literal('video'),
    src: yazi,
    baslik: z.string().optional(),
    otomatik: z.boolean().optional(),
    sessiz: z.boolean().optional(),
    dongu: z.boolean().optional(),
  }),
  z.strictObject({ tur: z.literal('iframe'), src: yazi }),
  z.strictObject({ tur: z.literal('ekrana-bak'), metin: z.string().optional() }),

  // Etkileşim
  z.strictObject({
    tur: z.literal('anket'),
    soru: yazi,
    secenekler: z.array(yazi).min(2),
    coklu: z.boolean().optional(),
  }),
  z.strictObject({
    tur: z.literal('soru'),
    soru: yazi,
    secenekler: z.array(yazi).min(2),
    dogru: z.union([z.number().int().min(0), z.array(z.number().int().min(0)).min(1)]),
    coklu: z.boolean().optional(),
    sure: pozitif.optional(),
    puan: pozitif.optional(),
  }),
  z.strictObject({
    tur: z.literal('acik-uclu'),
    soru: yazi,
    uzunluk: z.number().int().positive().max(2000).optional(),
  }),
  z.strictObject({
    tur: z.literal('kelime-bulutu'),
    soru: yazi,
    enFazla: z.number().int().min(1).max(10).optional(),
  }),
  z.strictObject({
    tur: z.literal('bayrak'),
    soru: yazi,
    cevap: z.union([yazi, z.array(yazi).min(1)]),
    ipucu: z.string().optional(),
    bicim: z.string().optional(),
    buyukKucuk: z.boolean().optional(),
    puan: pozitif.optional(),
  }),
  z.strictObject({
    tur: z.literal('isaretle'),
    gorsel: yazi,
    soru: z.string().optional(),
    bolgeler: z.array(bolge).min(1),
    enFazla: z.number().int().positive().optional(),
    puan: pozitif.optional(),
  }),
  z.strictObject({
    tur: z.literal('siralama'),
    baslik: z.string().optional(),
    adet: z.number().int().positive().max(50).optional(),
  }),

  // Özel sahne: dersler/<ders>/sahneler/<ad>/ altındaki HTML/JS uygulaması
  z.strictObject({
    tur: z.literal('ozel'),
    ad: z.string().regex(/^[a-z0-9-]+$/, 'Sadece küçük harf, rakam ve tire'),
    ayar: z.record(z.string(), z.unknown()).optional(),
    gizli: z.record(z.string(), z.unknown()).optional(),
    panel: z.array(panelDugmesi).optional(),
    puan: pozitif.optional(),
    ogrenciYayini: z.boolean().optional(),
    // Yükleyici doldurur
    dosyalar: z
      .object({ sahne: z.string(), ogrenci: z.string(), panel: z.string(), sunucu: z.boolean() })
      .optional(),
  }),
])

export const adimSemasi = z
  .strictObject({
    id: z.string().regex(/^[a-zA-Z0-9_-]+$/).optional(),
    sahne: sahneSemasi.optional(),
    ogrenci: sahneSemasi.optional(),
    not: z.string().optional(),
    // Editörden "gizle": true ise adım yüklenen derste atlanır (dosyada kalır).
    pasif: z.boolean().optional(),
  })
  .refine(a => a.sahne || a.ogrenci, 'Adımda en az "sahne" ya da "ogrenci" olmalı')

// Bir bölüm ayrı dosyada da tutulabilir: ders.yaml'da "bolumler/01-giris.yaml" gibi bir yol yazılır.
// Yükleyici (dersOku) yolu okuyup içeriği buraya gömer; şema her zaman gömülü bölüm görür.
export const bolumSemasi = z.strictObject({
  ad: yazi,
  adimlar: z.array(adimSemasi).min(1),
})

export const duzenler = ['sunum', 'ortak-ekran', 'ayri-ekranlar'] as const

export const dersSemasi = z.strictObject({
  ad: yazi,
  aciklama: z.string().optional(),
  duzen: z.enum(duzenler).default('ayri-ekranlar'),
  // Öğrenciler kendi puanını üst barda görsün mü?
  puanGoster: z.boolean().default(false),
  bolumler: z.array(bolumSemasi).min(1),
})

export type Sahne = z.infer<typeof sahneSemasi>
export type Adim = z.infer<typeof adimSemasi>
export type Bolum = z.infer<typeof bolumSemasi>
export type SahneTuru = Sahne['tur']
export type SahneOf<T extends SahneTuru> = Extract<Sahne, { tur: T }>
export type Duzen = (typeof duzenler)[number]
export type Bolge = z.infer<typeof bolge>

export interface DersAdim {
  no: number
  id: string
  bolumNo: number
  bolumAd: string
  sahne?: Sahne
  ogrenci?: Sahne
  not?: string
}

export interface YukluDers {
  id: string
  ad: string
  aciklama?: string
  duzen: Duzen
  puanGoster: boolean
  bolumler: { ad: string; ilkAdim: number }[]
  adimlar: DersAdim[]
  // sahneler/ altındaki özel sahne klasörleri (anlık gönderim için)
  ozelSahneler: string[]
}

export interface DersOzeti {
  id: string
  ad: string
  aciklama?: string
  duzen: Duzen
  adimSayisi: number
  hata?: string
}

// --- Editör: dersin ham, düzenlenebilir kaynağı (dosyalara bölünmüş haliyle) ---
// Yüklü ders (YukluDers) işlenmiştir (yollar çözülmüş, pasif atılmış). Editör ise
// ham kaynağı okur/yazar: pasif adımlar dahil, göreli yollar olduğu gibi.
export interface KaynakBolum {
  // "bolumler/01-giris.yaml" ya da eski tarz gömülü bölümde null
  dosya: string | null
  ad: string
  adimlar: Adim[]
}

export interface DersKaynak {
  id: string
  ad: string
  aciklama?: string
  duzen: Duzen
  puanGoster: boolean
  // sahneler/ altındaki mevcut özel sahne klasörleri (editörde "ozel" eklerken listelenir)
  ozelSahneler: string[]
  bolumler: KaynakBolum[]
}

// Cevap toplanan türler
export const etkilesimliTurler: readonly SahneTuru[] = [
  'anket',
  'soru',
  'acik-uclu',
  'kelime-bulutu',
  'bayrak',
  'isaretle',
  'ozel',
]

export function etkilesimliMi(s?: Sahne | null): boolean {
  return !!s && etkilesimliTurler.includes(s.tur)
}

// Projeksiyon yüzü: "sahne" verilmemişse öğrenci yüzü (soru ve canlı sonuç) gösterilir.
export function sahneYuzu(adim: DersAdim): Sahne {
  return (adim.sahne ?? adim.ogrenci)!
}

// Adımın cevap toplayan sahnesi: önce öğrenci yüzü, yoksa projeksiyon yüzü.
export function etkinlikSahnesi(adim: DersAdim): Sahne | null {
  if (etkilesimliMi(adim.ogrenci)) return adim.ogrenci!
  if (etkilesimliMi(adim.sahne)) return adim.sahne!
  return null
}
