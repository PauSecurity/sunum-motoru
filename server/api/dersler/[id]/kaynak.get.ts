// Editör: dersin ham, düzenlenebilir kaynağı (yalnızca öğretmen).
export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  try {
    return { kaynak: await dersKaynakOku(getRouterParam(event, 'id') ?? '') }
  } catch (e: any) {
    throw createError({ statusCode: 400, message: e.message })
  }
})
