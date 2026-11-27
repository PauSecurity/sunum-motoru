export default defineNuxtConfig({
  compatibilityDate: '2026-08-01',
  devtools: { enabled: false },
  // Tüm ekranlar canlı WebSocket ile çalıştığı için sunucu tarafı render gereksiz.
  ssr: false,
  css: ['~/assets/css/main.css'],
  app: {
    head: {
      title: 'Canlı Ders Platformu',
      htmlAttrs: { lang: 'tr' },
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' }],
    },
  },
  nitro: {
    experimental: { websocket: true },
  },
  runtimeConfig: {
    // .env: NUXT_OGRETMEN_SIFRE
    ogretmenSifre: '',
    // .env: NUXT_OTURUM_ANAHTARI (boşsa her açılışta rastgele üretilir, oturumlar yeniden başlatınca düşer)
    oturumAnahtari: '',
    // .env: NUXT_DERSLER_KLASORU (boşsa <çalışma klasörü>/dersler)
    derslerKlasoru: '',
    // .env: NUXT_TUNEL_METRIK, ör. http://tunel:2000 (cloudflared metrik adresi)
    tunelMetrik: '',
    public: {
      // .env: NUXT_PUBLIC_SITE_URL. Tünel yoksa katılım adresi olarak bu gösterilir.
      siteUrl: '',
    },
  },
})
