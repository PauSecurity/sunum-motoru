export default defineEventHandler(event => {
  ogretmenCereziSil(event)
  return { ok: true }
})
