// Katılım sayfası kodu doğrulamak için kullanır; sadece ders adını döndürür.
export default defineEventHandler(event => {
  if (!hizSiniri(`oda:${istemciIp(event)}`, 300, 60 * 1000)) {
    throw createError({ statusCode: 429, message: 'Çok fazla deneme' })
  }
  const oda = odalar.get(getRouterParam(event, 'kod') ?? '')
  if (!oda) throw createError({ statusCode: 404, message: 'Oda bulunamadı' })
  return { dersAd: oda.ders.ad, katilimKapali: oda.katilimKapali }
})
