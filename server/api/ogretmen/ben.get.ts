export default defineEventHandler(event => ({
  giris: ogretmenMi(event),
  sifreAyarli: !!useRuntimeConfig().ogretmenSifre,
}))
