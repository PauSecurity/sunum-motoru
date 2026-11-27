import type { IstemciMesaji } from '#shared/protokol'

// Tek WebSocket uç noktası. İlk mesaj "merhaba" ile rol ve oda bildirilir;
// öğretmen ve sahne rolleri imzalı öğretmen çereziyle doğrulanır.

const esler = new Map<string, Es>()

function reddet(peer: any, mesaj: string) {
  peer.send(JSON.stringify({ t: 'gecersiz', mesaj }))
  peer.close(4000, 'gecersiz')
}

export default defineWebSocketHandler({
  message(peer, message) {
    let m: IstemciMesaji
    try {
      const metin = message.text()
      if (metin.length > 64_000) return
      m = JSON.parse(metin)
    } catch {
      return
    }
    if (!m || typeof m !== 'object') return

    const es = esler.get(peer.id)
    if (es) {
      mesajIsle(es, m)
      return
    }
    if (m.t !== 'merhaba') return

    const oda = typeof m.kod === 'string' ? odalar.get(m.kod) : undefined
    if (!oda) return reddet(peer, 'Oda bulunamadı. Kod doğru mu, ders bitti mi?')

    if (m.rol === 'ogretmen' || m.rol === 'sahne') {
      if (!ogretmenCerezGecerli(peer.request?.headers.get('cookie'))) return reddet(peer, 'Öğretmen girişi gerekli')
      esler.set(peer.id, esEkle(peer, m.rol, oda))
      return
    }

    if (m.rol === 'ogrenci') {
      const o = typeof m.ogrenci?.id === 'string' ? oda.ogrenciler.get(m.ogrenci.id) : undefined
      if (!o || typeof m.ogrenci?.gizli !== 'string' || !esitMi(o.gizli, m.ogrenci.gizli))
        return reddet(peer, 'Oturum geçersiz; yeniden katıl.')
      esler.set(peer.id, esEkle(peer, 'ogrenci', oda, o.id))
    }
  },

  close(peer) {
    const es = esler.get(peer.id)
    if (es) {
      esler.delete(peer.id)
      esKaldir(es)
    }
  },

  error(peer) {
    const es = esler.get(peer.id)
    if (es) {
      esler.delete(peer.id)
      esKaldir(es)
    }
  },
})
