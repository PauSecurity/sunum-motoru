import type { DersKaynak } from '#shared/ders'

// Editör: dersi bölüm dosyalarına + manifest'e yazar (yalnızca öğretmen).
// Bozuk ders kaydedilmez; doğrulama hataları 400 ile Türkçe döner.
export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  const id = getRouterParam(event, 'id') ?? ''
  const govde = await readBody<{ kaynak?: DersKaynak }>(event).catch(() => null)
  if (!govde?.kaynak || typeof govde.kaynak !== 'object')
    throw createError({ statusCode: 400, message: 'Kaynak gönderilmedi' })
  try {
    await dersKaynakYaz(id, { ...govde.kaynak, id })
    return { ok: true }
  } catch (e: any) {
    throw createError({ statusCode: 400, message: e.message })
  }
})
