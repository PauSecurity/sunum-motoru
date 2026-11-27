export default defineEventHandler(event => {
  ogretmenGerekli(event)
  const oda = odalar.get(getRouterParam(event, 'kod') ?? '')
  if (!oda) throw createError({ statusCode: 404, message: 'Oda bulunamadı' })
  setResponseHeader(event, 'Content-Disposition', `attachment; filename="ders-${oda.kod}-sonuclar.json"`)
  return odaSonuclari(oda)
})
