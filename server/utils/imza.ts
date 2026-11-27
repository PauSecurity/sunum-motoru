import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { H3Event } from 'h3'

// İmzalı çerezler: öğretmen oturumu ("og") ve öğrencinin ders dosyalarına erişimi ("ok").

const OGRETMEN_SURESI = 12 * 60 * 60 // saniye

let anahtar: string | null = null

function anahtarAl() {
  if (!anahtar) {
    const k = useRuntimeConfig().oturumAnahtari as string
    if (k && k.length >= 16) {
      anahtar = k
    } else {
      anahtar = randomBytes(32).toString('hex')
      console.warn('[oturum] NUXT_OTURUM_ANAHTARI yok; geçici anahtar üretildi, yeniden başlatınca oturumlar düşer.')
    }
  }
  return anahtar
}

function hmac(deger: string) {
  return createHmac('sha256', anahtarAl()).update(deger).digest('base64url')
}

export function esitMi(a: string, b: string) {
  const ha = createHash('sha256').update(a).digest()
  const hb = createHash('sha256').update(b).digest()
  return timingSafeEqual(ha, hb)
}

export function imzala(deger: string) {
  return `${deger}.${hmac(deger)}`
}

export function imzaCoz(imzali?: string | null): string | null {
  if (!imzali) return null
  const i = imzali.lastIndexOf('.')
  if (i < 1) return null
  const deger = imzali.slice(0, i)
  return esitMi(imzali.slice(i + 1), hmac(deger)) ? deger : null
}

export function cerezOku(baslik: string | null | undefined, ad: string): string | null {
  if (!baslik) return null
  for (const parca of baslik.split(';')) {
    const [a, ...d] = parca.trim().split('=')
    if (a === ad) {
      try {
        return decodeURIComponent(d.join('='))
      } catch {
        return null
      }
    }
  }
  return null
}

function guvenliMi(event: H3Event) {
  return getRequestProtocol(event, { xForwardedProto: true }) === 'https'
}

const cerezAyari = (event: H3Event, maxAge: number) => ({
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: guvenliMi(event),
  path: '/',
  maxAge,
})

// --- Öğretmen ---

export function ogretmenCereziVer(event: H3Event) {
  const bitis = Math.floor(Date.now() / 1000) + OGRETMEN_SURESI
  setCookie(event, 'og', imzala(`og:${bitis}`), cerezAyari(event, OGRETMEN_SURESI))
}

export function ogretmenCereziSil(event: H3Event) {
  deleteCookie(event, 'og', { path: '/' })
}

export function ogretmenCerezGecerli(cerezBasligi: string | null | undefined) {
  const deger = imzaCoz(cerezOku(cerezBasligi, 'og'))
  if (!deger?.startsWith('og:')) return false
  return Number(deger.slice(3)) > Date.now() / 1000
}

export function ogretmenMi(event: H3Event) {
  return ogretmenCerezGecerli(getRequestHeader(event, 'cookie'))
}

export function ogretmenGerekli(event: H3Event) {
  if (!ogretmenMi(event)) throw createError({ statusCode: 401, message: 'Öğretmen girişi gerekli' })
}

// --- Öğrenci ---

export function ogrenciCereziVer(event: H3Event, kod: string, id: string) {
  setCookie(event, 'ok', imzala(`${kod}:${id}`), cerezAyari(event, 12 * 60 * 60))
}

export function ogrenciCerezi(event: H3Event): { kod: string; id: string } | null {
  const deger = imzaCoz(getCookie(event, 'ok'))
  if (!deger) return null
  const [kod, id] = deger.split(':')
  return kod && id ? { kod, id } : null
}

// --- Basit hız sınırı ---

const sayaclar = new Map<string, { n: number; bitis: number }>()

export function hizSiniri(anahtar: string, adet: number, sureMs: number) {
  const simdi = Date.now()
  const s = sayaclar.get(anahtar)
  if (!s || s.bitis < simdi) {
    sayaclar.set(anahtar, { n: 1, bitis: simdi + sureMs })
    if (sayaclar.size > 5000) for (const [k, v] of sayaclar) if (v.bitis < simdi) sayaclar.delete(k)
    return true
  }
  s.n++
  return s.n <= adet
}

export function istemciIp(event: H3Event) {
  return (
    getRequestHeader(event, 'cf-connecting-ip') ??
    getRequestIP(event, { xForwardedFor: true }) ??
    'bilinmiyor'
  )
}
