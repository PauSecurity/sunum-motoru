// Kaba kuvvet: sınıf 3 haneli kasa şifresini birlikte dener.
// Şifre ctx.gizli içinde durur; hiçbir tarayıcıya gönderilmez.
//
// ctx: ayar, gizli, ortak (herkese gider), kisisel(id), ogrenciler(), gonder(hedef, veri),
//      puan(id, n), simdi(), yenile()

const BEKLEME_MS = 10_000

function baslat(ctx) {
  ctx.gizli.kod = String(Math.floor(Math.random() * 1000)).padStart(3, '0')
  ctx.ortak = {
    // 1000 bitlik denenmiş haritası, onaltılık metin olarak (küçük kalsın diye)
    denenen: '0'.repeat(250),
    toplam: 0,
    acan: null,
    kod: null,
    kilit: false,
    ipucu: null,
    basla: ctx.simdi(),
    bitis: null,
  }
}

function isaretle(hex, n) {
  const i = Math.floor(n / 4)
  const deger = parseInt(hex[i], 16) | (1 << (n % 4))
  return hex.slice(0, i) + deger.toString(16) + hex.slice(i + 1)
}

export default {
  baslat,

  mesaj(ctx, veri, kimden) {
    if (kimden.rol !== 'ogrenci' || ctx.ortak.acan) return
    const tahmin = String(veri?.tahmin ?? '')
    if (!/^\d{3}$/.test(tahmin)) return ctx.gonder({ kisi: kimden.id }, { tur: 'hata', mesaj: '3 haneli bir sayı yaz' })

    const ben = ctx.kisisel(kimden.id)
    const simdi = ctx.simdi()
    if (ctx.ortak.kilit && (ben.bekle ?? 0) > simdi) {
      return ctx.gonder({ kisi: kimden.id }, { tur: 'bekle', kalan: Math.ceil((ben.bekle - simdi) / 1000) })
    }

    ben.deneme = (ben.deneme ?? 0) + 1
    ctx.ortak.toplam++
    ctx.ortak.denenen = isaretle(ctx.ortak.denenen, Number(tahmin))

    if (tahmin === ctx.gizli.kod) {
      ctx.ortak.acan = kimden.ad
      ctx.ortak.kod = tahmin
      ctx.ortak.bitis = simdi
      ben.acti = true
      ctx.puan(kimden.id, Number(ctx.ayar.puan ?? 20))
      ctx.gonder('herkes', { tur: 'acildi', ad: kimden.ad })
      return
    }

    ben.yanlis = (ben.yanlis ?? 0) + 1
    if (ctx.ortak.kilit && ben.yanlis % 3 === 0) {
      ben.bekle = simdi + BEKLEME_MS
      ctx.gonder({ kisi: kimden.id }, { tur: 'bekle', kalan: BEKLEME_MS / 1000 })
    } else {
      ctx.gonder({ kisi: kimden.id }, { tur: 'yanlis', tahmin })
    }
  },

  komut(ctx, komut) {
    if (komut === 'yeni') {
      const kilit = ctx.ortak.kilit
      baslat(ctx)
      ctx.ortak.kilit = kilit
      for (const o of ctx.ogrenciler()) Object.assign(ctx.kisisel(o.id), { yanlis: 0, bekle: 0, acti: false })
    } else if (komut === 'kilit') {
      ctx.ortak.kilit = !ctx.ortak.kilit
    } else if (komut === 'ipucu') {
      ctx.ortak.ipucu = `İlk hane: ${ctx.gizli.kod[0]}`
    }
  },
}
