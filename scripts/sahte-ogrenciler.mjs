// Yük testi: N sahte öğrenci odaya katılır, öğretmen adımları gezer, öğrenciler cevap verir.
// Kullanım:
//   node scripts/sahte-ogrenciler.mjs                       (yerel, 80 öğrenci, örnek ders)
//   ADRES=https://xxx.trycloudflare.com N=60 node scripts/sahte-ogrenciler.mjs
// Şifre .env dosyasından okunur. Sonunda oda kapatılır.

import { readFileSync } from 'node:fs'
import WebSocket from 'ws'

const ADRES = process.env.ADRES ?? 'http://localhost:3000'
const N = Number(process.env.N ?? 80)
const DERS = process.env.DERS ?? 'ornek-ders'
const sifre =
  process.env.NUXT_OGRETMEN_SIFRE?.trim() ||
  readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/NUXT_OGRETMEN_SIFRE=(.*)/)?.[1]?.trim()
if (!sifre) throw new Error('NUXT_OGRETMEN_SIFRE bulunamadı (.env veya ortam değişkeni gerekli)')
const bekle = ms => new Promise(r => setTimeout(r, ms))
const json = { 'content-type': 'application/json' }
const yerel = /localhost|127.0.0.1/.test(ADRES)

const giris = await fetch(`${ADRES}/api/ogretmen/giris`, { method: 'POST', headers: json, body: JSON.stringify({ sifre }) })
if (!giris.ok) throw new Error(`Giriş başarısız: ${giris.status}`)
const cerez = giris.headers.get('set-cookie').split(';')[0]
const oda = await (
  await fetch(`${ADRES}/api/odalar`, { method: 'POST', headers: { ...json, cookie: cerez }, body: JSON.stringify({ dersId: DERS }) })
).json()
console.log(`Oda ${oda.kod} · ${N} öğrenci · ${ADRES}`)

function baglan(rol, ogrenci, basliklar = {}) {
  const ws = new WebSocket(`${ADRES.replace(/^http/, 'ws')}/_ws`, { headers: basliklar })
  const s = { ws, durum: null, bayt: 0, mesaj: 0, olay: 0, son: Date.now() }
  ws.on('message', d => {
    s.bayt += d.length
    s.mesaj++
    s.son = Date.now()
    const m = JSON.parse(d)
    if (m.t === 'durum') s.durum = m.d
    if (m.t === 'olay') s.olay++
  })
  ws.on('open', () => ws.send(JSON.stringify({ t: 'merhaba', rol, kod: oda.kod, ogrenci })))
  return s
}

const ogretmen = baglan('ogretmen', undefined, { cookie: cerez })
const ogrenciler = []
const katilBasla = Date.now()
for (let i = 0; i < N; i++) {
  const r = await (
    await fetch(`${ADRES}/api/katil`, {
      method: 'POST',
      // Yerelde her öğrenci ayrı IP gibi görünsün (Cloudflare bu başlığı dışarıdan kabul etmez)
      headers: yerel ? { ...json, 'cf-connecting-ip': `10.0.${i >> 8}.${i & 255}` } : json,
      body: JSON.stringify({ kod: oda.kod, ad: `Öğrenci ${i + 1}` }),
    })
  ).json()
  if (!r.id) throw new Error(`Katılım başarısız: ${JSON.stringify(r)}`)
  ogrenciler.push(baglan('ogrenci', { id: r.id, gizli: r.gizli }))
}
await bekle(1000)
console.log(`Katılım: ${Date.now() - katilBasla} ms, öğretmenin gördüğü: ${ogretmen.durum?.ogrenciler.filter(o => o.cevrimici).length}`)

const komut = k => ogretmen.ws.send(JSON.stringify({ t: 'komut', k }))
const ders = ogretmen.durum && (await (await fetch(`${ADRES}/api/dersler/${DERS}`, { headers: { cookie: cerez } })).json()).ders

function rastgeleCevap(s) {
  switch (s?.tur) {
    case 'anket':
      return s.coklu ? [Math.floor(Math.random() * s.secenekler.length)] : Math.floor(Math.random() * s.secenekler.length)
    case 'soru':
      return s.coklu ? [Math.floor(Math.random() * s.secenekler.length)] : Math.floor(Math.random() * s.secenekler.length)
    case 'acik-uclu':
      return `Cevap ${Math.random().toString(36).slice(2, 8)}`
    case 'kelime-bulutu':
      return [['şifre', 'gizlilik', 'veri', 'hacker', 'güven'][Math.floor(Math.random() * 5)]]
    case 'bayrak':
      return Math.random() < 0.3 ? 'sifre123' : 'yanlis'
    case 'isaretle':
      return Array.from({ length: 4 }, () => ({ x: Math.random() * 100, y: Math.random() * 100 }))
    default:
      return null
  }
}

const gecikmeler = []
for (const adim of ders.adimlar) {
  komut({ ad: 'adim', no: adim.no })
  const t0 = Date.now()
  // Herkes yeni adımı görene kadar bekle
  while (Date.now() - t0 < 5000) {
    if (ogrenciler.every(o => o.durum?.yuz?.id?.startsWith(`a${adim.no}`) || (!o.durum?.yuz && !adim.ogrenci))) break
    await bekle(10)
  }
  gecikmeler.push(Date.now() - t0)

  for (const o of ogrenciler) {
    const y = o.durum?.yuz
    if (!y?.etkinlikId) continue
    if (y.sahne.tur === 'ozel') {
      // Kaba kuvvet sahnesi: herkes 5 rastgele deneme
      for (let k = 0; k < 5; k++)
        o.ws.send(JSON.stringify({ t: 'ozel', etkinlikId: y.etkinlikId, islem: 'gonder', veri: { tahmin: String(Math.floor(Math.random() * 1000)).padStart(3, '0') } }))
    } else {
      const veri = rastgeleCevap(y.sahne)
      if (veri != null) o.ws.send(JSON.stringify({ t: 'cevap', etkinlikId: y.etkinlikId, veri }))
    }
  }
  await bekle(400)
}

const e = Object.values(ogretmen.durum.etkinlikler)[0]
const bayt = ogrenciler.reduce((a, o) => a + o.bayt, 0)
const sirali = [...gecikmeler].sort((a, b) => a - b)
console.log(`Adım sayısı: ${gecikmeler.length}`)
console.log(`Adım yayılma süresi (herkese ulaşma): ortalama ${Math.round(gecikmeler.reduce((a, b) => a + b, 0) / gecikmeler.length)} ms, en kötü ${sirali.at(-1)} ms`)
console.log(`Öğrenci başına alınan veri: ${(bayt / N / 1024).toFixed(1)} KB, mesaj: ${Math.round(ogrenciler.reduce((a, o) => a + o.mesaj, 0) / N)}`)
console.log(`Son etkinlik katılım: ${e?.katilan ?? '-'} / ${N}`)
console.log(`Sıralama ilk 3: ${ogretmen.durum.siralama.slice(0, 3).map(s => `${s.ad}=${s.puan}`).join(', ')}`)

komut({ ad: 'kapat' })
await bekle(300)
process.exit(0)
