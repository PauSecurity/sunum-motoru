// Sunum modu için dersin tamamı ve meme listesi (yalnızca öğretmen)
export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  try {
    const ders = await dersAl(getRouterParam(event, 'id') ?? '', true)
    return { ders, memeler: await memeleriListele() }
  } catch (e: any) {
    throw createError({ statusCode: 400, message: e.message })
  }
})
