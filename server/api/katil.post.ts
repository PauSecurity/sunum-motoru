export default defineEventHandler(async event => {
  // Oda kodu tahminine karşı. Okulda herkes aynı IP arkasında olabilir, sınır geniş tutuldu.
  if (!hizSiniri(`katil:${istemciIp(event)}`, 150, 60 * 1000)) {
    throw createError({ statusCode: 429, message: 'Çok fazla deneme. Biraz bekle.' })
  }
  const govde = await readBody<{ kod?: unknown; ad?: unknown }>(event).catch(() => null)
  const oda = typeof govde?.kod === 'string' ? odalar.get(govde.kod.trim()) : undefined
  if (!oda) throw createError({ statusCode: 404, message: 'Oda bulunamadı. Kodu kontrol et.' })

  const sonuc = ogrenciEkle(oda, typeof govde?.ad === 'string' ? govde.ad : '')
  if (typeof sonuc === 'string') throw createError({ statusCode: 400, message: sonuc })

  ogrenciCereziVer(event, oda.kod, sonuc.id)
  return { kod: oda.kod, id: sonuc.id, gizli: sonuc.gizli, ad: sonuc.ad }
})
