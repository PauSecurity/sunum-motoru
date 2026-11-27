// Öğretmen açık bir odayı kapatır (bağlantılar kesilir, bellekteki oda silinir).
export default defineEventHandler(event => {
  ogretmenGerekli(event)
  const kod = getRouterParam(event, 'kod')
  const oda = kod ? odalar.get(kod) : undefined
  if (!oda) throw createError({ statusCode: 404, message: 'Oda bulunamadı' })
  odaKapat(oda)
  return { ok: true }
})
