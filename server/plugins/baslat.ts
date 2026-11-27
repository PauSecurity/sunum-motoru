export default defineNitroPlugin(() => {
  const g = globalThis as any
  if (g.__dersBaslatildi) return
  g.__dersBaslatildi = true

  if (!useRuntimeConfig().ogretmenSifre) {
    console.warn('[ayar] NUXT_OGRETMEN_SIFRE boş; öğretmen girişi kapalı. .env dosyasına ekle.')
  }
  console.log(`[dersler] Klasör: ${derslerKlasoru()}`)
  tunelIzle(tumOdalariKirlet)
  setInterval(eskiOdalariTemizle, 10 * 60 * 1000)
})
