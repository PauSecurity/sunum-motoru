import type { YukluDers } from '#shared/ders'
import type { Durum, IstemciMesaji, OgretmenKomutu, Rol, SunucuMesaji } from '#shared/protokol'

export type OdaOlayi = Extract<SunucuMesaji, { t: 'olay' | 'ozelKomut' }>

export interface OdaBaglantisi {
  gonder: (m: IstemciMesaji) => void
  olayDinle: (fn: (m: OdaOlayi) => void) => () => void
}

export const ODA_BAGLANTISI = Symbol('oda-baglantisi') as InjectionKey<OdaBaglantisi>

// WebSocket bağlantısı: kopunca artan beklemeyle yeniden bağlanır, Cloudflare'in boşta
// bağlantı kesmesine karşı nabız gönderir. Sunucu her seferinde tam durum yollar.
export function useOda<D extends Durum = Durum>(rol: Rol, kod: string, ogrenci?: { id: string; gizli: string }) {
  const durum = shallowRef<D | null>(null)
  const ders = shallowRef<YukluDers | null>(null)
  const baglanti = ref<'baglaniyor' | 'acik' | 'koptu'>('baglaniyor')
  const hata = ref<string | null>(null)
  const bitis = ref<{ neden: 'atildin' | 'kapandi' | 'gecersiz'; mesaj?: string } | null>(null)
  const dinleyiciler = new Set<(m: OdaOlayi) => void>()

  let ws: WebSocket | null = null
  let deneme = 0
  let bitti = false
  let hataZamani: ReturnType<typeof setTimeout> | undefined
  let yenidenZamani: ReturnType<typeof setTimeout> | undefined

  function baglan() {
    if (bitti) return
    clearTimeout(yenidenZamani)
    const protokol = location.protocol === 'https:' ? 'wss' : 'ws'
    const soket = new WebSocket(`${protokol}://${location.host}/_ws`)
    ws = soket
    soket.onopen = () => {
      deneme = 0
      baglanti.value = 'acik'
      soket.send(JSON.stringify({ t: 'merhaba', rol, kod, ogrenci }))
    }
    soket.onmessage = e => {
      let m: SunucuMesaji
      try {
        m = JSON.parse(e.data)
      } catch {
        return
      }
      switch (m.t) {
        case 'durum':
          durum.value = m.d as D
          break
        case 'ders':
          ders.value = m.d
          break
        case 'olay':
        case 'ozelKomut':
          for (const fn of dinleyiciler) fn(m)
          break
        case 'saat':
          saatAyarla(m.simdi)
          break
        case 'hata':
          hata.value = m.mesaj
          clearTimeout(hataZamani)
          hataZamani = setTimeout(() => (hata.value = null), 4000)
          break
        case 'atildin':
        case 'kapandi':
          bitti = true
          bitis.value = { neden: m.t }
          break
        case 'gecersiz':
          bitti = true
          bitis.value = { neden: 'gecersiz', mesaj: m.mesaj }
          break
      }
    }
    soket.onclose = () => {
      if (ws !== soket) return
      ws = null
      if (bitti) return
      baglanti.value = 'koptu'
      yenidenZamani = setTimeout(baglan, Math.min(500 * 2 ** deneme++, 8000))
    }
  }

  function gonder(m: IstemciMesaji) {
    if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify(m))
  }

  function komut(k: OgretmenKomutu) {
    gonder({ t: 'komut', k })
  }

  // Telefon kilitten açılınca beklemeden yeniden bağlan
  function gorunurluk() {
    if (document.visibilityState === 'visible' && !ws && !bitti) {
      deneme = 0
      baglan()
    }
  }

  let nabiz: ReturnType<typeof setInterval> | undefined
  onMounted(() => {
    baglan()
    nabiz = setInterval(() => gonder({ t: 'nabiz' }), 20_000)
    document.addEventListener('visibilitychange', gorunurluk)
  })
  onBeforeUnmount(() => {
    bitti = true
    clearInterval(nabiz)
    clearTimeout(yenidenZamani)
    document.removeEventListener('visibilitychange', gorunurluk)
    ws?.close()
  })

  const baglantiNesnesi: OdaBaglantisi = {
    gonder,
    olayDinle(fn) {
      dinleyiciler.add(fn)
      return () => dinleyiciler.delete(fn)
    },
  }
  provide(ODA_BAGLANTISI, baglantiNesnesi)

  return { durum, ders, baglanti, hata, bitis, gonder, komut }
}
