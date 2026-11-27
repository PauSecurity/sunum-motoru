// Öğrencinin oturumu tarayıcıda tutulur; sayfa yenilenince ya da telefon kilitlenince
// aynı kişi olarak geri dönülür.

export interface OgrenciOturumu {
  kod: string
  id: string
  gizli: string
  ad: string
}

const ANAHTAR = 'ders-oturumu'

export function oturumOku(): OgrenciOturumu | null {
  try {
    const v = JSON.parse(localStorage.getItem(ANAHTAR) ?? 'null')
    return v && typeof v.kod === 'string' && typeof v.id === 'string' && typeof v.gizli === 'string' ? v : null
  } catch {
    return null
  }
}

export function oturumYaz(o: OgrenciOturumu) {
  try {
    localStorage.setItem(ANAHTAR, JSON.stringify(o))
  } catch {
    // Gizli sekme vb.: oturum sadece bu sayfa açık kaldıkça sürer
  }
}

export function oturumSil() {
  try {
    localStorage.removeItem(ANAHTAR)
  } catch {}
}

// Sayfa yenilense bile localStorage yoksa bellekte tutmak için
export const bellekOturumu = { deger: null as OgrenciOturumu | null }
