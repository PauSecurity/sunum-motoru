/*
 * Ders SDK: özel sahnelerin (dersler/<ders>/sahneler/<ad>/*.html) odayla konuşma aracı.
 * Kullanım: <script src="/ders-sdk.js"></script>, sonra global "ders" nesnesi.
 * Ayrıntılı rehber: dersler/README.md
 */
;(function () {
  var durum = null
  var dinle = { hazir: [], degisim: [], olay: [], komut: [] }

  function yolla(m) {
    if (window.parent !== window) window.parent.postMessage(m, location.origin)
  }

  function cagir(liste, a, b) {
    for (var i = 0; i < liste.length; i++) {
      try {
        liste[i](a, b)
      } catch (e) {
        console.error('[ders-sdk]', e)
      }
    }
  }

  var ders = {
    // Ben kimim: { rol: 'ogretmen' | 'sahne' | 'ogrenci', id, ad, grup }
    get ben() {
      return durum ? durum.ben : null
    },
    // ders.yaml'daki "ayar" alanı
    get ayar() {
      return durum ? durum.ayar : {}
    },
    // Odanın bu sahnedeki ortak durumu (herkes okur; öğretmen, sahne ve sunucu.mjs yazar)
    get ortak() {
      return durum ? durum.ortak : {}
    },
    // Öğrencinin kendi kaydı
    get kendi() {
      return durum ? durum.kendi : {}
    },
    // Öğretmen ve sahne için: tüm öğrenciler { id: { ad, grup, kendi } }
    get kisiler() {
      return durum ? durum.kisiler : null
    },
    // Odaya bağlı mı (sunum modunda ve önizlemede değilse true)
    get bagli() {
      return !!(durum && durum.bagli)
    },
    get onizleme() {
      return !!(durum && durum.onizleme)
    },

    // İlk durum gelince bir kez çağrılır
    hazir: function (fn) {
      if (durum) fn(ders)
      else dinle.hazir.push(fn)
    },
    // Ortak/kişisel durum her değiştiğinde (ilk durum dahil)
    degisince: function (fn) {
      dinle.degisim.push(fn)
      if (durum) fn(ders)
    },
    // Odadan gelen olaylar: fn(veri, kimden)
    dinle: function (fn) {
      dinle.olay.push(fn)
    },
    // Paneldeki özel düğmelerden gelen komutlar: fn(komut, veri)
    komut: function (fn) {
      dinle.komut.push(fn)
    },

    // Olay gönder. Hedef: 'herkes' | 'ogretmen' | { grup: 'Grup 1' } | { kisi: '<id>' }
    // Öğrenciden giden olay varsayılan olarak öğretmene ve sahneye gider.
    gonder: function (veri, hedef) {
      yolla({ ders: 'gonder', veri: veri, hedef: hedef })
    },
    // Öğrenci: kendi kaydını güncelle (birleştirir)
    kaydet: function (veri) {
      yolla({ ders: 'kaydet', veri: veri })
    },
    // Öğretmen/sahne: ortak durumu güncelle (birleştirir)
    ortakYaz: function (veri) {
      yolla({ ders: 'ortak', veri: veri })
    },
    // Puan. Öğrenci kendine (ders.yaml'daki "puan" sınırına kadar), öğretmen birine (kime: öğrenci id)
    puan: function (n, kime) {
      yolla({ ders: 'puan', veri: n, kime: kime })
    },
  }

  window.addEventListener('message', function (e) {
    if (e.source !== window.parent || e.origin !== location.origin) return
    var m = e.data
    if (!m || typeof m !== 'object') return
    if (m.ders === 'durum') {
      var ilk = !durum
      durum = m.durum
      if (ilk) {
        cagir(dinle.hazir, ders)
        dinle.hazir = []
      }
      cagir(dinle.degisim, ders)
    } else if (m.ders === 'olay') {
      cagir(dinle.olay, m.veri, m.kimden)
    } else if (m.ders === 'komut') {
      cagir(dinle.komut, m.komut, m.veri)
    }
  })

  window.ders = ders
  yolla({ ders: 'hazir' })
})()
