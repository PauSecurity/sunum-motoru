import { duzenler, type Duzen } from '#shared/ders'

export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  const govde = await readBody<{ dersId?: unknown; duzen?: unknown }>(event).catch(() => null)
  if (typeof govde?.dersId !== 'string') throw createError({ statusCode: 400, message: 'Ders seçilmedi' })
  const duzen = duzenler.includes(govde.duzen as Duzen) ? (govde.duzen as Duzen) : undefined
  try {
    const oda = await odaAc(govde.dersId, duzen)
    return { kod: oda.kod }
  } catch (e: any) {
    throw createError({ statusCode: 400, message: e.message })
  }
})
