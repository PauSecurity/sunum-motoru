import type { Duzen, Sahne } from './ders'

// WebSocket mesajları. Her mesaj JSON ve "t" alanı türünü söyler.
// Sunucu her zaman tam durum gönderir (fark değil); istemci gelen durumu olduğu gibi gösterir.

export type Rol = 'ogretmen' | 'sahne' | 'ogrenci'

export type Hedef =
  | { tur: 'herkes' }
  | { tur: 'grup'; grup: string }
  | { tur: 'kisi'; id: string }

// Özel sahne olaylarının hedefi
export type OzelHedef =
  | 'herkes'
  | 'ogretmen'
  | { grup: string }
  | { kisi: string }

export type OgretmenKomutu =
  | { ad: 'adim'; no: number; hedef?: Hedef }
  | { ad: 'ileri' }
  | { ad: 'geri' }
  | { ad: 'anlik'; sahne: Sahne; hedef: Hedef; sahneyeDe: boolean }
  | { ad: 'sahneyiTemizle' }
  | { ad: 'hedefleriTemizle' }
  | { ad: 'kilit'; acik: boolean }
  | { ad: 'katilim'; acik: boolean }
  | { ad: 'duzen'; duzen: Duzen }
  | { ad: 'puanGoster'; acik: boolean }
  | {
      ad: 'etkinlik'
      id: string
      acik?: boolean
      goster?: boolean
      sonucGoster?: boolean
      sahnede?: boolean
      asama?: 'cevap' | 'sonuc' | 'aciklama'
      sifirla?: boolean
    }
  | { ad: 'sec'; id: string; ogrenciId: string }
  | { ad: 'grupla'; sayi: number }
  | { ad: 'grupAta'; ogrenciId: string; grup: string | null }
  | { ad: 'gruplariSil' }
  | { ad: 'adDegistir'; ogrenciId: string; yeniAd: string }
  | { ad: 'at'; ogrenciId: string }
  | { ad: 'puanVer'; ogrenciId: string; puan: number }
  | { ad: 'puanlariSifirla' }
  | { ad: 'meme'; hedef: 'sahne' | 'herkes' }
  | { ad: 'memeKapat' }
  | { ad: 'qr'; acik: boolean }
  | { ad: 'harita'; acik: boolean }
  | { ad: 'ozelKomut'; etkinlikId: string; komut: string; veri?: unknown }
  | { ad: 'dersYenile' }
  | { ad: 'kapat' }

export type IstemciMesaji =
  | { t: 'merhaba'; rol: Rol; kod: string; ogrenci?: { id: string; gizli: string } }
  | { t: 'cevap'; etkinlikId: string; veri: unknown }
  | {
      t: 'ozel'
      etkinlikId: string
      islem: 'gonder' | 'kaydet' | 'ortak' | 'puan'
      veri: unknown
      hedef?: OzelHedef
      kime?: string
    }
  | { t: 'komut'; k: OgretmenKomutu }
  | { t: 'nabiz' }

export interface Kimden {
  rol: Rol
  id?: string
  ad?: string
  grup?: string | null
}

export type SunucuMesaji =
  | { t: 'durum'; d: Durum }
  | { t: 'ders'; d: import('./ders').YukluDers }
  | { t: 'olay'; etkinlikId: string; veri: unknown; kimden: Kimden }
  | { t: 'ozelKomut'; etkinlikId: string; komut: string; veri?: unknown }
  | { t: 'hata'; mesaj: string }
  | { t: 'saat'; simdi: number }
  | { t: 'atildin' }
  | { t: 'kapandi' }
  | { t: 'gecersiz'; mesaj: string }

// --- Durum ---

export interface OdaBilgisi {
  kod: string
  dersId: string
  dersAd: string
  duzen: Duzen
  puanGoster: boolean
  katilimKapali: boolean
  // "Diyagram göster" ile açılan büyük resim katmanı herkeste açık mı
  haritaAcik: boolean
  // Herkese açık adres (tünel). Yoksa istemci kendi adresini kullanır.
  adres: string | null
  bolumler: { ad: string; ilkAdim: number }[]
}

// Bir ekranda gösterilen şey: projeksiyon yüzü ya da öğrenciye giden yayın
export interface Yuz {
  id: string
  sahne: Sahne
  etkinlikId: string | null
  // Ayrı ekranlar düzeninde projeksiyonun aynısı öğrenciye gösteriliyorsa
  ayna?: boolean
}

export interface EtkinlikGorunumu {
  id: string
  acik: boolean
  gosterildi: boolean
  sonucGoster: boolean
  sahnede: boolean
  asama: 'cevap' | 'sonuc' | 'aciklama'
  baslangic: number
  // Süreli soruda saniye (projeksiyonda slayt gösterilirken de geri sayım çıksın diye)
  sure: number | null
  katilan: number
  // Toplu sonuç; sonuç gizliyken null
  ozet: unknown
  // Doğru cevap ya da çözüm; açılmadıysa null
  aciklama: unknown
}

export interface OgrenciEtkinlik extends EtkinlikGorunumu {
  cevap: unknown
  geriBildirim: unknown
}

export interface OgretmenEtkinlik extends EtkinlikGorunumu {
  sahne: Sahne
  cevaplar: { ogrenciId: string; ad: string; veri: unknown; dogru: boolean | null; puan: number; zaman: number }[]
  secili: string[]
  ozetTam: unknown
}

export interface OzelDurum {
  ortak: Record<string, unknown>
  kendi?: Record<string, unknown>
  kisiler?: Record<string, { ad: string; grup: string | null; kendi: Record<string, unknown> }>
}

export interface Meme {
  id: number
  dosya: string
  hedef: 'sahne' | 'herkes'
}

export interface SiraSatiri {
  ad: string
  puan: number
}

export interface OgrenciDurumu {
  rol: 'ogrenci'
  oda: OdaBilgisi
  ben: { id: string; ad: string; grup: string | null; puan: number | null; sira: number | null }
  kilit: boolean
  yuz: Yuz | null
  etkinlik: OgrenciEtkinlik | null
  ozel: OzelDurum | null
  meme: Meme | null
  siralama: SiraSatiri[] | null
}

export interface SahneDurumu {
  rol: 'sahne'
  oda: OdaBilgisi
  adimNo: number
  adimSayisi: number
  bolumAd: string
  yuz: Yuz
  etkinlik: EtkinlikGorunumu | null
  ozel: OzelDurum | null
  ogrenciSayisi: number
  qr: boolean
  meme: Meme | null
  siralama: SiraSatiri[] | null
}

export interface YayinOzeti {
  id: string
  etiket: string
  etkinlikId: string | null
  adimNo: number | null
}

export interface OgrenciSatiri {
  id: string
  ad: string
  grup: string | null
  cevrimici: boolean
  puan: number
  yayinId: string | null
  cevapladi: boolean
}

export interface OgretmenDurumu {
  rol: 'ogretmen'
  oda: OdaBilgisi
  adimNo: number
  sahneYuzu: Yuz
  sahneOzel: boolean
  yayinlar: {
    herkes: YayinOzeti | null
    gruplar: Record<string, YayinOzeti>
    kisiler: Record<string, YayinOzeti>
  }
  ogrenciler: OgrenciSatiri[]
  gruplar: string[]
  etkinlikler: Record<string, OgretmenEtkinlik>
  ozel: Record<string, OzelDurum>
  kilit: boolean
  qr: boolean
  meme: Meme | null
  siralama: SiraSatiri[]
  // Herkese giden öğrenci yüzü (kilitliyse ya da "ekrana bak" ise null)
  ogrenciYuzu: Yuz | null
  // Gruba ya da kişiye özel içerik gören öğrenci sayısı
  farkliSayisi: number
  sahneSayisi: number
}

export type Durum = OgrenciDurumu | SahneDurumu | OgretmenDurumu
