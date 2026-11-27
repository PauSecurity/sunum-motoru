> **Evrensel şablon ders:** Kendi dersini sıfırdan başlatmak için `dersler/ornek-ders/` klasörünü kopyalayıp çoğaltabilirsin (`ornek-ders/README.md`).
> **Yapay zekâ ajanları için teknik şartname:** [`dersler/AGENTS.md`](AGENTS.md)

# Ders yazma rehberi

Her ders `dersler/` altında bir klasördür. Klasör adı dersin kimliğidir (küçük harf, rakam, tire).
Site derlenmeden okunur: dosyayı kaydet, öğretmen sayfasında **↻ Yeniden yükle**, açık bir odada panelde **↻ Ders**.
Hata varsa öğretmen sayfasında tam yeriyle görünür (ör. `2. bölüm › 3. adım › ogrenci.secenekler: …`).

```
dersler/
  benim-dersim/
    ders.yaml          ← üst bilgi + bölüm sırası (manifest ya da gömülü bölümler)
    bolumler/          ← her bölüm ayrı YAML dosyası (01-giris.yaml, 02-…); web editörü buraya yazar
    medya/             ← görsel, video, ses (ders.yaml'da "medya/dosya.png" diye yazılır)
    sahneler/          ← özel sahneler (HTML/JS), aşağıda
  _memeler/            ← buraya atılan her video/görsel M tuşuyla rastgele açılır
```

> **Web Editörü:** YAML dosyalarını elle düzenlemek zorunda değilsin! Öğretmen sayfasında (`/ogretmen`) **✎ Düzenle** (veya **+ Yeni ders**) düğmesiyle tarayıcı üzerinden bölüm ve adımları sürükle-bırak ile sıralayabilir, gizleyebilir ve düzenleyebilirsin.

> `ders.yaml` ve `sunucu.mjs` dosyaları tarayıcıya **asla** gönderilmez; doğru cevaplar orada güvende.
> `medya/` ve `sahneler/` altındaki diğer dosyalar sadece öğretmene ve o dersin odasındaki öğrencilere açıktır.

## ders.yaml

```yaml
ad: Dersin adı
aciklama: Öğretmen sayfasında görünen kısa açıklama   # isteğe bağlı
duzen: ayri-ekranlar      # sunum | ortak-ekran | ayri-ekranlar (panelden canlı da değişir)
puanGoster: false         # öğrenciler kendi puanını üst barda görsün mü

bolumler:
  - ad: Giriş
    adimlar:
      - sahne: { tur: kapak, baslik: Merhaba }
      - sahne: { tur: soru-metni, metin: "Siber güvenlik nedir?" }
        ogrenci: { tur: kelime-bulutu, soru: "İlk aklına gelen kelime?" }
        not: Sadece öğretmen panelinde görünen konuşma notu
```

### Düzenler

| Düzen | Öğrenci cihazında ne görünür (adımda `ogrenci` yoksa) |
|---|---|
| `sunum` | Oda yok; ders sadece **▶ Sun** ile sunulur. Canlı odada açılırsa `ortak-ekran` gibi davranır. |
| `ortak-ekran` | "Ekrana bak". Herkes projeksiyondan izler, telefonlar sadece etkileşimde kullanılır. |
| `ayri-ekranlar` | Projeksiyonun aynısı. Projeksiyon olmasa da ders yürür. |

### Adım

| Alan | Anlamı |
|---|---|
| `sahne` | Projeksiyonda (ortak ekranda) görünen. Yazılmazsa `ogrenci` gösterilir: soru + canlı sonuç. |
| `ogrenci` | Öğrenci cihazında görünen. Yazılmazsa düzene göre ayna ya da "Ekrana bak". |
| `not` | Panelde görünen not. |
| `id` | İsteğe bağlı sabit kimlik (sonuç dosyasında görünür). |

Panelden bir adım **herkese**, bir **gruba** ya da **tek kişiye** gönderilebilir (Yayınla'nın yanındaki **Kime**). Plansız içerik için panelde **Anlık içerik hazırla** var.
Slayt + öğrenci etkinliği olan adımda **Sonuçlar** aşaması, slaytın yerine etkinliğin sonuçlarını projeksiyona getirir.

### Sunum türleri

```yaml
{ tur: kapak, baslik: …, alt: … }            # alt isteğe bağlı
{ tur: baslik, baslik: …, alt: … }
{ tur: liste, baslik: …, maddeler: [a, b, { baslik: c, metin: "Tıklanınca açılan açıklama" }] }
{ tur: soru-metni, metin: "Büyük, ortalı\nçok satırlı yazı" }
{ tur: bolum, baslik: Ağ Güvenliği, sira: 1 }  # bölüm kapağı
{ tur: bolumler, baslik: Bölelim }             # tüm bölümler kart olarak; tıklayınca oraya gider
{ tur: metin, baslik: …, metin: "**Markdown**, `kod`, ```blok```, ![](medya/a.png)" }
{ tur: gorsel, src: medya/resim.png, baslik: … }
{ tur: video, src: medya/video.mp4, otomatik: true, sessiz: false, dongu: false }
{ tur: iframe, src: https://… }                # herhangi bir web sayfası
{ tur: ekrana-bak, metin: … }
{ tur: siralama, baslik: …, adet: 10 }         # puan tablosu
```

### Etkileşim türleri

Puan sadece `puan` yazılan etkinliklerde verilir.

```yaml
# Anket: canlı bar grafik. coklu: true ise birden çok seçim
{ tur: anket, soru: …, secenekler: [A, B, C], coklu: false }

# Doğru cevaplı soru. dogru: 0'dan başlayan sıra (ya da [0, 2]). sure saniye.
# Süreliyse hızlı cevap daha çok puan alır (en az yarısı).
{ tur: soru, soru: …, secenekler: [A, B, C], dogru: 1, sure: 20, puan: 100 }

# Açık uçlu: panelde cevaba tıklayınca projeksiyonda görünür
{ tur: acik-uclu, soru: …, uzunluk: 280 }

# Kelime bulutu: kişi başı en fazla enFazla kelime
{ tur: kelime-bulutu, soru: …, enFazla: 3 }

# Bayrak (CTF): sınırsız deneme (1,5 sn arayla). İlk çözen tam puan, sonrakiler azalan.
# cevap bir liste de olabilir. buyukKucuk: true ise harf büyüklüğü önemli.
{ tur: bayrak, soru: …, cevap: sifre123, ipucu: …, bicim: "flag{...}", puan: 50 }

# Görselde işaretleme. Bölgeler yüzde cinsinden: x, y sol üst köşe; gen, yuk boyut.
# Öğrenciye sadece bölge sayısı gider. Yanlış işaret puanı düşürür.
- tur: isaretle
  gorsel: medya/eposta.png
  soru: Şüpheli noktaları işaretle
  puan: 60
  enFazla: 9          # isteğe bağlı, varsayılan bölge sayısı + 3
  bolgeler:
    - { x: 32, y: 12, gen: 38, yuk: 5, aciklama: Gönderen adresi sahte }
```

Bölge koordinatlarını bulmak için: görseli bir resim düzenleyicide aç, pikseli görselin genişliğine/yüksekliğine böl, 100 ile çarp.

## Özel sahne: sınır web teknolojileri

Hazır türler yetmediğinde istediğin her şeyi HTML/CSS/JS ile yazabilirsin: canvas, WebGL, ses, kamera, CDN kütüphaneleri…

```
dersler/benim-dersim/sahneler/oyunum/
  index.html     ← projeksiyon yüzü (zorunlu; yoksa ogrenci.html)
  ogrenci.html   ← öğrenci yüzü (yoksa index.html)
  panel.html     ← öğretmen panelindeki önizleme (yoksa index.html)
  sunucu.mjs     ← sunucuda çalışan kurallar (isteğe bağlı)
  …              ← diğer js, css, görseller (göreli yolla)
```

```yaml
- sahne:
    tur: ozel
    ad: oyunum                  # klasör adı
    ayar: { zorluk: 3 }         # sahneye giden ayarlar (ders.ayar)
    gizli: { cevap: "42" }      # sadece sunucu.mjs görür
    puan: 20                    # sunucu.mjs yoksa öğrencinin kendine verebileceği en fazla puan
    panel:                      # panelde düğmeler → ders.komut / sunucu.mjs komut()
      - { ad: Başlat, komut: basla }
  ogrenci: { tur: ozel, ad: oyunum }   # aynı ad: ayar/panel/puan bir kez yazılır
```

Her HTML dosyası SDK'yı yükler:

```html
<script src="/ders-sdk.js"></script>
<script>
  ders.hazir(() => console.log(ders.ben))   // { rol: 'ogretmen' | 'sahne' | 'ogrenci', id, ad, grup }

  ders.degisince(() => {                     // ortak/kişisel durum değişince (ilk durum dahil)
    ders.ortak     // odanın bu sahnedeki ortak durumu (herkes okur)
    ders.kendi     // öğrencinin kendi kaydı
    ders.kisiler   // öğretmen/sahne: { id: { ad, grup, kendi } }
    ders.ayar      // ders.yaml'daki ayar
  })

  ders.dinle((veri, kimden) => {})           // olaylar
  ders.komut((komut, veri) => {})            // paneldeki düğmeler

  ders.gonder({ hamle: 3 })                  // öğrenciden: öğretmene ve sahneye gider
  ders.gonder({ tur: 'basla' }, 'herkes')    // öğretmen/sahneden: herkese, { grup: 'Grup 1' } ya da { kisi: id }
  ders.kaydet({ skor: 5 })                   // öğrenci: kendi kaydını güncelle
  ders.ortakYaz({ asama: 2 })                // öğretmen/sahne: ortak durumu güncelle
  ders.puan(10)                              // öğrenci kendine (puan sınırına kadar)
  ders.puan(10, ogrenciId)                   // öğretmen/sahne birine
</script>
```

`ders.bagli` sunum modunda ve odasız önizlemede `false` olur; sahne o durumda da düzgün görünsün.

### sunucu.mjs: hile yapılamayan kurallar

Öğrenciler DevTools'u açacak. Cevap, rastgele sayı, puan gibi her şeyi sunucuda tut:

```js
export default {
  // Etkinlik ilk açıldığında (ve "Sıfırla"da)
  baslat(ctx) {
    ctx.gizli.sayi = Math.floor(Math.random() * 100)
    ctx.ortak = { bulan: null }
  },
  // ders.gonder(...) ile gelen her mesaj. kimden: { rol, id, ad, grup }
  mesaj(ctx, veri, kimden) {
    if (Number(veri.tahmin) === ctx.gizli.sayi) {
      ctx.ortak.bulan = kimden.ad
      ctx.puan(kimden.id, 10)
      ctx.gonder('herkes', { tur: 'bitti', ad: kimden.ad })
    } else {
      ctx.gonder({ kisi: kimden.id }, { tur: 'yanlis' })
    }
  },
  // ders.kaydet(...) (yazılmazsa kişisel kayda olduğu gibi eklenir)
  kaydet(ctx, veri, kimden) {},
  // Paneldeki düğmeler
  komut(ctx, komut, veri) {},
}
```

`ctx`: `ayar`, `gizli` (sadece sunucu), `ortak` (herkese gider), `kisisel(id)`, `ogrenciler()`,
`gonder(hedef, veri)`, `puan(id, n)`, `simdi()`, `yenile()` (setTimeout gibi mesaj dışı değişikliklerden sonra ekranları güncellemek için).

`sunucu.mjs` sunucuda tam yetkiyle çalışır; sadece kendi yazdığın kodu koy.
Tam örnek: `dersler/ornek-ders/sahneler/kaba-kuvvet/`.
