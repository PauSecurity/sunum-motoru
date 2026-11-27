// ============================================================================
// ŞABLON ÖZEL SAHNE SUNUCU MODÜLÜ (sunucu.mjs)
// ============================================================================
// Kural 1: Tüm gizli cevaplar, doğrular ve puan kuralları BURADA (ctx.gizli)
//          tutulur. Öğrenci DevTools'tan yalnızca ctx.ortak ve kendi ctx.kisisel
//          nesnesini görebilir; ctx.gizli hiçbir tarayıcıya gitmez.
// Kural 2: Durumu değiştiren olayların sonunda ctx.yenile() çağırın (mesaj ve
//          komut sonrası oda motoru da kirletir ama zamanlayıcı/async işlerde şarttır).
// Kural 3: Periyodik setInterval başlatırsanız referansını `ctx.gizli.dongu`
//          içinde tutun; oda kapanınca platform otomatik clearInterval() yapar!
// ============================================================================

function temizMetin(deger, maks = 60) {
  return String(deger ?? '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .trim()
    .slice(0, maks)
}

function sifirla(ctx, durum = 'kapali') {
  const gizliCevap = temizMetin(ctx.gizli?.cevap || ctx.ayar?.varsayilanCevap || 'kale', 40)
  const puan = Math.max(1, Number(ctx.gizli?.puan ?? ctx.ayar?.puan ?? 50))

  // Gizli alanlar: tarayıcıya ASLA gitmez!
  ctx.gizli = {
    cevap: gizliCevap,
    puan,
    cozenler: new Set(),
  }

  // Ortak alanlar: öğretmen, projeksiyon ve tüm öğrenciler okuyabilir.
  // NOT: "konteyner" nesnesi tanımlandığında öğretmen panelinde otomatik olarak
  // "🐳 Sandbox: ▶ Aç / ↻ Restart / ⏹ Kapat" kontrol çubuğu belirir!
  ctx.ortak = {
    konteyner: {
      ad: 'sablon-sandbox',
      durum, // 'kapali' | 'acik'
    },
    baslik: ctx.ayar?.baslik || 'Deney İstasyonu',
    gorev: ctx.ayar?.gorev || 'Girdiyi dene ve sonucu gözlemle.',
    korumaAcik: false,
    ipucuAcik: false,
    ipucuMetni: ctx.ayar?.ipucuMetni || '',
    denemeSayisi: 0,
    cozenSayisi: 0,
    loglar: [],
  }

  // Her öğrencinin kişisel ekran durumunu sıfırla
  for (const o of ctx.ogrenciler()) {
    const k = ctx.kisisel(o.id)
    k.deneme = 0
    k.cozdu = false
    k.sonMesaj = null
  }
}

export default {
  // Etkinlik ilk açıldığında ve "Etkinliği sıfırla" dendiğinde bir kez çalışır.
  baslat(ctx) {
    sifirla(ctx, 'kapali')
  },

  // Öğrenci veya öğretmenden ders.gonder(...) geldiğinde çalışır.
  mesaj(ctx, veri, kimden) {
    if (kimden.rol !== 'ogrenci') return
    const o = ctx.ortak
    const k = ctx.kisisel(kimden.id)

    if (o.konteyner?.durum !== 'acik') {
      k.sonMesaj = { tur: 'uyari', metin: '⏳ İstasyon henüz öğretmen tarafından açılmadı.' }
      ctx.yenile()
      return
    }

    const girdi = temizMetin(veri?.girdi, 60)
    if (!girdi) {
      k.sonMesaj = { tur: 'uyari', metin: 'Boş girdi gönderilemez.' }
      ctx.yenile()
      return
    }

    o.denemeSayisi++
    k.deneme = (k.deneme ?? 0) + 1

    const zaman = new Date(ctx.simdi()).toLocaleTimeString('tr', { hour12: false })

    // Koruma/savunma açıkken tüm istekler kontrollü şekilde engellenir (demo mantığı)
    if (o.korumaAcik) {
      k.sonMesaj = {
        tur: 'engel',
        metin: `🛡️ Koruma Aktif: "${girdi}" denemesi güvenlik katmanı tarafından engellendi.`,
      }
      o.loglar = [{ ad: kimden.ad, durum: 'engel', zaman }, ...o.loglar].slice(0, 12)
      ctx.yenile()
      return
    }

    const dogru = girdi.toLocaleLowerCase('tr') === String(ctx.gizli.cevap).toLocaleLowerCase('tr')
    if (dogru) {
      let kazanilan = 0
      if (!ctx.gizli.cozenler.has(kimden.id)) {
        ctx.gizli.cozenler.add(kimden.id)
        ctx.puan(kimden.id, ctx.gizli.puan)
        kazanilan = ctx.gizli.puan
        k.cozdu = true
        o.cozenSayisi = ctx.gizli.cozenler.size
      }
      k.sonMesaj = {
        tur: 'basari',
        metin: kazanilan > 0 ? `🎉 Doğru! +${kazanilan} puan kazandın.` : '✓ Zaten çözmüştün!',
      }
      o.loglar = [{ ad: kimden.ad, durum: 'basari', zaman }, ...o.loglar].slice(0, 12)
    } else {
      k.sonMesaj = { tur: 'hata', metin: `✗ "${girdi}" beklenen sonuç değil.` }
      o.loglar = [{ ad: kimden.ad, durum: 'hata', zaman }, ...o.loglar].slice(0, 12)
    }
    ctx.yenile()
  },

  // Öğretmen panelindeki "panel:" düğmelerinden veya Sandbox çubuğundan gelen komutlar:
  komut(ctx, komut) {
    if (komut === 'konteyner-ac') {
      ctx.ortak.konteyner.durum = 'acik'
    } else if (komut === 'konteyner-kapat') {
      ctx.ortak.konteyner.durum = 'kapali'
    } else if (komut === 'konteyner-restart') {
      sifirla(ctx, 'acik')
    } else if (komut === 'koruma') {
      ctx.ortak.korumaAcik = !ctx.ortak.korumaAcik
    } else if (komut === 'ipucu') {
      ctx.ortak.ipucuAcik = !ctx.ortak.ipucuAcik
    } else if (komut === 'sifirla') {
      sifirla(ctx, ctx.ortak.konteyner?.durum ?? 'kapali')
    }
    ctx.yenile()
  },

  // İsteğe bağlı: Bir öğrenci odadan atılırsa temizlik yap.
  ayrildi(ctx, ogrenciId) {
    if (ctx.gizli.cozenler?.delete(ogrenciId)) {
      ctx.ortak.cozenSayisi = ctx.gizli.cozenler.size
      ctx.yenile()
    }
  },
}
