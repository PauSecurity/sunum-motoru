import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, join, resolve, sep } from 'node:path'

// Ders medyası ve özel sahne dosyaları. ders.yaml ve sunucu.mjs (cevaplar, kurallar) asla servis edilmez.
// Erişim: öğretmen ya da o dersin odasındaki öğrenci.

const TURLER: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.mp3': 'audio/mpeg',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.woff2': 'font/woff2',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
}

function erisimVar(event: Parameters<typeof ogretmenMi>[0], dersId: string) {
  if (ogretmenMi(event)) return true
  const c = ogrenciCerezi(event)
  const oda = c && odalar.get(c.kod)
  if (!oda || !oda.ogrenciler.has(c.id)) return false
  return dersId === '_memeler' || oda.ders.id === dersId
}

export default defineEventHandler(async event => {
  const parcalar = (getRouterParam(event, 'yol') ?? '').split('/').map(p => decodeURIComponent(p))
  const [dersId, ...kalan] = parcalar
  const yasak = () => createError({ statusCode: 404, message: 'Bulunamadı' })

  if (!dersId || !kalan.length) throw yasak()
  if (parcalar.some(p => !p || p.startsWith('.') || p.includes('\\') || p.includes('\0'))) throw yasak()
  if (dersId !== '_memeler' && kalan[0] !== 'medya' && kalan[0] !== 'sahneler') throw yasak()
  const dosyaAdi = kalan[kalan.length - 1]!
  if (/^sunucu\./i.test(dosyaAdi) || /\.ya?ml$/i.test(dosyaAdi)) throw yasak()
  if (!erisimVar(event, dersId)) throw createError({ statusCode: 403, message: 'Erişim yok' })

  const kok = resolve(derslerKlasoru())
  const dosya = resolve(join(kok, dersId, ...kalan))
  if (!dosya.startsWith(kok + sep)) throw yasak()

  const bilgi = await stat(dosya).catch(() => null)
  if (!bilgi?.isFile()) throw yasak()

  setResponseHeader(event, 'Content-Type', TURLER[extname(dosya).toLowerCase()] ?? 'application/octet-stream')
  setResponseHeader(event, 'Cache-Control', 'private, max-age=60')
  setResponseHeader(event, 'Accept-Ranges', 'bytes')
  setResponseHeader(event, 'X-Content-Type-Options', 'nosniff')

  // Telefonlarda video oynatma için parça parça (Range) istek desteği
  const aralik = getRequestHeader(event, 'range')
  const eslesme = aralik && /^bytes=(\d*)-(\d*)$/.exec(aralik)
  if (eslesme && (eslesme[1] || eslesme[2])) {
    let bas = eslesme[1] ? Number(eslesme[1]) : bilgi.size - Number(eslesme[2])
    let son = eslesme[1] && eslesme[2] ? Number(eslesme[2]) : bilgi.size - 1
    bas = Math.max(0, bas)
    son = Math.min(son, bilgi.size - 1)
    if (bas > son) {
      setResponseStatus(event, 416)
      setResponseHeader(event, 'Content-Range', `bytes */${bilgi.size}`)
      return ''
    }
    setResponseStatus(event, 206)
    setResponseHeader(event, 'Content-Range', `bytes ${bas}-${son}/${bilgi.size}`)
    setResponseHeader(event, 'Content-Length', son - bas + 1)
    return sendStream(event, createReadStream(dosya, { start: bas, end: son }))
  }
  setResponseHeader(event, 'Content-Length', bilgi.size)
  return sendStream(event, createReadStream(dosya))
})
