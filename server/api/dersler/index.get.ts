export default defineEventHandler(async event => {
  ogretmenGerekli(event)
  return { dersler: await dersleriYukle() }
})
