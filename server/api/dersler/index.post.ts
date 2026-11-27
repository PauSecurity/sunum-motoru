export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  const govde = await readBody<{ ad?: string }>(event).catch(() => null)
  try {
    const id = await dersOlustur(govde?.ad ?? '')
    return { id }
  } catch (e: any) {
    throw createError({ statusCode: 400, message: e.message })
  }
})
