// cloudflared'ın metrik sunucusundaki /quicktunnel ucundan herkese açık adresi okur.

let genelAdres: string | null = null
let izleniyor = false

export function genelAdresAl() {
  return genelAdres
}

export function tunelIzle(degisince: () => void) {
  const metrik = useRuntimeConfig().tunelMetrik as string
  if (!metrik || izleniyor) return
  izleniyor = true

  const yokla = async () => {
    try {
      // cloudflared bu ucu text/plain olarak verir; JSON elle çözülür
      const yanit = await fetch(`${metrik}/quicktunnel`, { signal: AbortSignal.timeout(3000) })
      const r = JSON.parse(await yanit.text()) as { hostname?: string }
      const yeni = r?.hostname ? `https://${r.hostname}` : null
      if (yeni !== genelAdres) {
        genelAdres = yeni
        if (yeni) console.log(`[tünel] Herkese açık adres: ${yeni}`)
        degisince()
      }
    } catch {
      // Tünel henüz hazır değil; sonraki turda tekrar denenir.
    }
  }
  yokla()
  setInterval(yokla, 10_000)
}
