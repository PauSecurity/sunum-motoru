export default defineEventHandler(async event => {
  const sifre = useRuntimeConfig().ogretmenSifre as string
  if (!sifre) throw createError({ statusCode: 503, message: 'Sunucuda öğretmen şifresi ayarlanmamış (.env)' })

  // Kaba kuvvete karşı: IP başına 10 dakikada 8 deneme
  if (!hizSiniri(`giris:${istemciIp(event)}`, 8, 10 * 60 * 1000)) {
    throw createError({ statusCode: 429, message: 'Çok fazla deneme. Biraz bekle.' })
  }

  const govde = await readBody<{ sifre?: unknown }>(event).catch(() => null)
  if (typeof govde?.sifre !== 'string' || !esitMi(govde.sifre, sifre)) {
    throw createError({ statusCode: 401, message: 'Şifre yanlış' })
  }
  ogretmenCereziVer(event)
  return { ok: true }
})
