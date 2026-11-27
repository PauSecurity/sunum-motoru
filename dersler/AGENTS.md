# AGENTS.md — Ders İçeriği ve Özel Sahne Üretim Rehberi (Yalnızca Ajanlar İçin)

> Bu belge, bu platforma (`dersler/`) **sıfırdan yeni ders ekleyen**, **mevcut bir dersi genişleten** veya **özel etkileşimli sahne (`sahneler/<ad>/`) geliştiren** yapay zekâ ajanları için eksiksiz teknik ve pedagojik şartnamedir.
>
> - İnsanlara yönelik özet rehber: [`README.md`](README.md)
> - Kopyalanabilir evrensel ders şablonu: [`ornek-ders/`](ornek-ders/README.md)
> - Platform kaynak kodu kuralları: [`../AGENTS.md`](../AGENTS.md)
> - **Tak-çalıştır repo kuralı:** Bu motor reposunda `.gitignore` gereği `dersler/<yeni-ders>/` klasörleri ve `_memeler/` medyaları motor reposuna eklenmez; yeni dersler kendi klasöründe (veya ayrı ders reposunda) yaşar.

---

## 1. Altın Mimari Kurallar

1. **Platform kodunu (`app/`, `server/`, `shared/`) düzenleme.** Ders içeriği yalnızca `dersler/<ders-id>/` altında YAML ve statik HTML/CSS/JS + opsiyonel `sunucu.mjs` dosyalarından oluşur; derleme gerektirmez.
2. **Yeni hazır tür ekleme.** Tek derse veya tek etkinliğe özgü her şey `dersler/<ders-id>/sahneler/<ad>/` altında **özel sahne (`tur: ozel`)** olarak yazılır.
3. **Katı şema doğrulaması (`z.strictObject`).** [`../shared/ders.ts`](../shared/ders.ts) içindeki tüm nesneler katıdır; şemada olmayan tek bir fazla alan (örn. yanlış yazılmış bir anahtar) tüm dersin yüklenmesini engeller (`400`).
4. **Sır güvenliği.** Bu platformun öğrencileri DevTools (`F12`) ve WebSocket trafiğini inceleyecektir. Doğru cevaplar, gizli anahtarlar, rastgele sayılar ve puan mantığı **asla** öğrenci durumuna gitmez (`sunucu.mjs` içinde yalnızca `ctx.gizli`'de tutulur).
5. **Türkçe arayüz ve adlandırma.** Ders içi tüm metinler, butonlar ve geri bildirimler Türkçe olmalı; dosya/klasör/alan adları ASCII uyumlu küçük harf olmalıdır.

---

## 2. Ders Klasörü Yapısı ve Dosya Kuralları

```text
dersler/
  _memeler/                     # Tüm derslerde M tuşu ile rastgele açılan medya
                                # Destekli uzantılar: mp4, webm, mov, gif, png, jpg, jpeg, webp, mp3, ogg, wav
  <ders-id>/                    # Kimlik regex: /^[a-zA-Z0-9][a-zA-Z0-9_-]*$/ (önerilen: kucuk-harf-tire)
    ders.yaml                   # Manifest: üst bilgi + bolumler listesi
    bolumler/                   # Önerilen modüler yapı (Web Editörü de buraya yazar)
      01-giris.yaml             # İsimler: /^[a-z0-9][a-z0-9-]*\.yaml$/i
      02-ana-konu.yaml
    medya/                      # Görsel, video, ses, SVG (YAML'da "medya/dosya.svg")
    sahneler/                   # Özel HTML/JS sahneleri (klasör adı: /^[a-z0-9-]+$/)
      harita/                   # Varsa üst çubukta otomatik "◆ Diyagram" düğmesi belirir!
        index.html
      benim-labim/
        index.html              # Projeksiyon yüzü (yoksa ogrenci.html kullanılır)
        ogrenci.html            # Telefon yüzü (yoksa index.html kullanılır)
        panel.html              # Opsiyonel: paneldeki monitör önizleme yüzü (yoksa index.html)
        sunucu.mjs              # Opsiyonel: sunucu tarafı kurallar & anti-hile durumu
```

### Dosya Erişim ve Güvenlik Sınırları ([`ders-dosya/[...yol].get.ts`](../server/routes/ders-dosya/[...yol].get.ts))
- Tarayıcıya yalnızca `dersler/<id>/medya/*`, `dersler/<id>/sahneler/*` ve `dersler/_memeler/*` servis edilir; erişim yalnızca öğretmene veya o dersin aktif odasındaki öğrenciye açıktır.
- `.yaml` / `.yml` dosyaları, `sunucu.*` dosyaları ve `.` ile başlayan yol parçaları HTTP rotasından **asla servis edilmez (404)**.
- Web Editörü (`dersKaynakYaz`) kaydederken `bolumler/` içinde `ders.yaml`'da referans verilmeyen `.yaml` dosyalarını siler. Bu yüzden taslak bölümleri `bolumler/` altında başıboş `.yaml` olarak bırakma; bunun yerine aktif olmayan adımları `pasif: true` ile işaretle.

---

## 3. `ders.yaml` ve `bolumler/*.yaml` Şeması

### Üst Bilgi (`ders.yaml`)
```yaml
ad: Dersin Görünen Adı              # Zorunlu (string veya sayı -> metne çevrilir)
aciklama: Karttaki kısa açıklama    # Opsiyonel
duzen: ayri-ekranlar                # sunum | ortak-ekran | ayri-ekranlar (varsayılan: ayri-ekranlar)
puanGoster: true                    # Öğrenciler üst barda kendi puanını görsün mü (varsayılan: false)
bolumler:                           # En az 1 bölüm (dosya yolu string veya gömülü nesne)
  - bolumler/01-giris.yaml
```

- **`duzen` modları:**
  - `sunum`: Oda açılmaz, `/sun/<id>` düz sunum modunda çalışır. Canlı odada açılırsa `ortak-ekran` gibi davranır.
  - `ortak-ekran`: Öğrencide yalnızca `ogrenci` yüzü olan adımlar görünür; diğer adımlarda `"Ekrana bak"` görünür.
  - `ayri-ekranlar`: Adımda `ogrenci` yoksa projeksiyon slaytı öğrenci telefonuna da aynalanır (`ayna: true`). Projeksiyonsuz sınıflarda da ders yürür.

### Bölüm Dosyası (`bolumler/NN-ad.yaml`)
```yaml
ad: Bölüm Başlığı
adimlar:
  - id: sabit-etkinlik-kimligi      # Opsiyonel (/^[a-zA-Z0-9_-]+$/). Yoksa otomatik "b{bi+1}a{ai+1}"
    pasif: false                    # Opsiyonel: true ise dosyada kalır ama derse yüklenmez
    sahne: { ... }                  # En az "sahne" veya "ogrenci" bulunmalı
    ogrenci: { ... }                # Opsiyonel
    not: |                          # Öğretmen panelinde görünen konuşma/yönetim notu
      ...
```

### Kritik YAML Tuzakları
1. **`: ` (iki nokta + boşluk) tuzağı:** Tek satırlık bir değerde (`baslik`, `alt`, `ozet`, `altNot`, `metin`, `soru`, `aciklama`) `: ` geçiyorsa değeri mutlaka çift tırnak `"..."` içine al (ve iç tırnakları `\"` ile kaçır) ya da `|` / `|-` blok skaler kullan. Aksi halde `yaml` ayrıştırıcı `Nested mappings are not allowed` hatası verir.
2. **Başta sıfır olan sayılar:** `cevap: "007"` veya `metin: "0123"` gibi baştaki sıfırın korunması gereken değerleri tırnakla. Tırnaksız `123456` sayı okunur ve `yazi` dönüştürücüsüyle `"123456"` olur (`0123` → `83` sekizlik/sayı riskinden kaçınmak için mutlaka tırnakla!).
3. **Sabit `id`:** Sırası sonradan değişebilecek önemli anket, soru, bayrak ve özel sahnelere mutlaka anlamlı sabit `id` ver (ör. `id: ddos-lab-etkinlik`); sonuç dışa aktarma JSON'unda bu kimlik görünür.
4. **Soru `dogru` indeksi:** 0'dan başlar ve `< secenekler.length` olmalıdır. Çoklu seçimde `dogru: [0, 2]` (ve istenirse `coklu: true`) kullanılır.

---

## 4. İki Yüzlü Adım Modeli (`sahne` vs `ogrenci`)

Platformdaki her adım iki yüzlüdür ([`oda.ts`](../server/utils/oda.ts) → `sahneYuzu`, `etkinlikSahnesi`, `yayinCoz`):

| YAML Tanımı | Projeksiyon (`sahne`) Ne Görür? | Öğrenci (`ogrenci`) Ne Görür? |
|---|---|---|
| Yalnızca `sahne` (sunum türü) | Slayt görünür | `ayri-ekranlar` ise slayt aynalanır; `ortak-ekran` ise `"Ekrana bak"` |
| Yalnızca `ogrenci` (etkinlik) | **Otomatik olarak soru + canlı grafik/sonuçlar** görünür | Dokunmatik etkileşim arayüzü |
| `sahne` (slayt) + `ogrenci` (etkinlik) | `Cevaplanıyor` aşamasında slayt/ipucu görünür; öğretmen **Sonuçlar** (`S`) aşamasına basınca (`sahnede: true`) etkinliğin sonucu slaytın yerini alır! | Dokunmatik etkileşim arayüzü |
| Aynı `tur: ozel` ve aynı `ad` ikisinde de | `index.html` (`bagli: true`) | `ogrenci.html` (`bagli: true`) |

> **Özel sahne birleştirme kuralı ([`dersler.ts:153`](../server/utils/dersler.ts#L153)):** Hem `sahne` hem `ogrenci` aynı `ad` ile `tur: ozel` kullanıyorsa `ayar`, `gizli`, `panel`, `puan`, `ogrenciYayini` alanlarını **bir kez `sahne` altına yaz**; `ogrenci` bloğuna sadece `{ tur: ozel, ad: ... }` yazman yeterlidir, yükleyici ikisini birleştirir.

---

## 5. Tüm Hazır Türler Referansı (`shared/ders.ts`)

### A. 14 Sunum Türü (`Sunum.vue`)

Projeksiyon kutusu `container-type: size` ile ölçeklenir ve içerik taşarsa `Sunum.vue` otomatik küçültme (`--olcek: 1` → `0.4` alt sınırı) uygular. Yine de okunaklılık için metinleri kısa tut ve yoğun bilgiyi slaytlara böl.

1. **`kapak`**: `{ tur: kapak, baslik: <yazi>, alt?: <string> }` — Ortalanmış gradyan kapak.
2. **`baslik`**: `{ tur: baslik, baslik: <yazi>, alt?: <string> }` — Tek fikir / geçiş slaytı.
3. **`bolum`**: `{ tur: bolum, baslik: <yazi>, sira?: <int> }` — Numaralı (`01`, `02`...) ana bölüm kapağı.
4. **`soru-metni`**: `{ tur: soru-metni, metin: <yazi> }` — Büyük, ortalanmış, çok satırlı (`\n` veya `|-`) tartışma sorusu.
5. **`liste`**: `{ tur: liste, baslik: <yazi>, maddeler: Array<yazi | { baslik: yazi, metin: yazi }> }`
   - Maddeler sadece string ise numaralı sabit kartlar görünür.
   - En az bir maddede `{ baslik, metin }` varsa **tıklanınca açılan akordeon** olur.
   - `maddeler.length > 4` olduğunda projeksiyonda otomatik **2 sütun** yerleşimine geçer.
   - `baslik` ve `metin` içinde satır içi `**kalın**`, `` `kod` `` ve `\n` çalışır. Önerilen aralık: 3–6 madde.
6. **`akis`**:
   ```yaml
   tur: akis
   baslik: <yazi>
   alt?: <string>
   ozet?: <string>                  # Üst vurgulu senaryo kutusu (**kalın**, `kod` destekli)
   adimlar:                         # En az 1; ideal 3-4 kart (1/3 -> tek satır, 2/4 -> 2'li grid)
     - etiket?: <string>
       baslik: <yazi>
       metin?: <string>             # **kalın**, `kod`, \n destekli
       vurgu?: normal | saldiri | savunma | uyari
   altNot?: <string>                # Alt altın renkli özet bandı
   ```
7. **`kartlar`**:
   ```yaml
   tur: kartlar
   baslik: <yazi>
   alt?: <string>
   kartlar:                         # En az 1; ideal 2-4 kart
     - etiket?: <string>
       baslik: <yazi>
       metin: <yazi>                # **kalın**, `kod`, \n destekli
       kod?: <string>               # Alt kısımda monospace terminal/kod bloğu
       renk?: bilgi | saldiri | savunma | vaka | kural
   altNot?: <string>
   ```
8. **`metin`**: `{ tur: metin, baslik?: <string>, metin: <yazi> }` — Tam Markdown (`marked`: başlıklar, listeler, alıntılar, kod blokları, göreli görseller `![](medya/a.svg)`).
9. **`bolumler`**: `{ tur: bolumler, baslik?: <string> }` — İlk bölüm hariç (`slice(1)`) tüm bölümleri tıklanabilir yol haritası kartı olarak listeler.
10. **`gorsel`**: `{ tur: gorsel, src: <yazi>, baslik?: <string> }` — Göreli (`medya/...`) veya tam URL (`https://...`), `object-fit: contain`.
11. **`video`**: `{ tur: video, src: <yazi>, baslik?: <string>, otomatik?: <bool>, sessiz?: <bool>, dongu?: <bool> }` — Range akışı destekler.
12. **`iframe`**: `{ tur: iframe, src: <yazi> }` — Harici web sayfası gömer.
13. **`ekrana-bak`**: `{ tur: ekrana-bak, metin?: <string> }` — Öğrenci ekranlarında 👀 + metin gösterir.
14. **`siralama`**: `{ tur: siralama, baslik?: <string>, adet?: <int 1..50> }` — Puan liderlik tablosu.

### B. 6 Yerleşik Etkileşim Türü (`server/turler/index.ts`)

Puan yalnızca `puan:` alanı tanımlandığında verilir.

1. **`anket`**: `{ tur: anket, soru: <yazi>, secenekler: <yazi[] min 2>, coklu?: <bool> }` — Puansız canlı bar grafik.
2. **`soru`**: `{ tur: soru, soru: <yazi>, secenekler: <yazi[] min 2>, dogru: <int>=0 | <int[] min 1>, coklu?: <bool>, sure?: <number>0, puan?: <number>0 }`
   - `dogru` alanı sunucu tarafından öğrenciye gitmeden sıyrılır (`gizle`).
   - `sure` verilirse hızlı cevap veren daha çok puan alır: çarpan `max(0.5, 1 - 0.5 * gecen / sure)`.
   - `dogru` dizi ve uzunluğu > 1 ise (veya `coklu: true` ise) çoklu seçim zorunludur; birebir küme eşitliğinde tam doğru sayılır.
3. **`acik-uclu`**: `{ tur: acik-uclu, soru: <yazi>, uzunluk?: <int 1..2000> }` — Varsayılan 280 karakter. Öğretmen view'da cevaplar `Anonim #N` olarak listelenir; seçilenler (`secili`) veya seçilmemişse tümü `Sonuçlar` aşamasında yansıtılır.
4. **`kelime-bulutu`**: `{ tur: kelime-bulutu, soru: <yazi>, enFazla?: <int 1..10> }` — Varsayılan 3 kelime, kelime başı max 30 karakter (küçük harfe çevrilir). Açılışta sonuçları otomatik gösterir (`varsayilanSonucGoster: true`).
5. **`bayrak`**: `{ tur: bayrak, soru: <yazi>, cevap: <yazi | yazi[] min 1>, ipucu?: <string>, bicim?: <string>, buyukKucuk?: <bool>, puan?: <number>0 }`
   - `cevap` öğrenciye gitmez (`gizle`).
   - 1,5 sn deneme soğuma süresi vardır. İlk çözen tam puan alır; sonraki çözenler sıra başına `%10` azalarak `%50` tabanına iner.
6. **`isaretle`**: `{ tur: isaretle, gorsel: <yazi>, soru?: <string>, bolgeler: [{ x, y, gen, yuk, aciklama? }] (min 1), enFazla?: <int>0, puan?: <number>0 }`
   - Koordinatlar görsel üzerinde yüzde (`x, y`: 0..100 sol üst köşe; `gen, yuk`: >0..100).
   - Öğrenciye `bolgeler` gönderilmez; yalnızca `bolgeSayisi` gider.
   - `enFazla` verilmezse `bolgeler.length + 3` uygulanır.
   - Puan formülü: `round(puan * max(0, (bulunan - 0.5 * yanlis) / toplam))`.

---

## 6. Pedagojik Ders Tasarımı ve Öğretmen Notu Standardı (`not:`)

Yeni derslerde kanıtlanmış şu öğretim omurgasını uygula:

1. **Yığılımlı (Kümülatif) Akış:** Katmanları/konuları birbirinin üstüne inşa et. Önceki bölümde tanıtılan bir kavramı yeni bölümde aktif kullan (ör. 1. Model'de öğrettiğin Hash/Çığ Etkisi'ni 3. Model'de Antivirüs vs. EDR farkında tekrar bağla).
2. **"Arkasında Bilinmeyen Terim Bırakma" Kuralı:** Bir etkinlikte, vakada veya `akis` slaytında geçecek teknik her terimi **bir adım önce `tur: liste` ile açıkla**. Öğrenci laboratuvara oturduğunda ekrandaki terimlere yabancı kalmamalıdır.
3. **Her Modülde 4 Adımlı Ritim:**
   - **Terimler (`liste`)** → **Mekanizma / Senaryo (`akis`)** → **Analiz + Saldırı/Savunma + Gerçek Vaka (`kartlar`)** → **Canlı Uygulama (`ozel` veya `soru` / `bayrak` / `isaretle`)**.
4. **Görsel Yoğunluk Sınırı:** Slaytlar okuma kitabı değil, projeksiyon ekranıdır. Uzun hikâyeyi, konuşma metnini ve *"Öğrenci şunu sorarsa ne dersin?"* ek bilgilerini slayta değil **`not:`** alanına koy!

### Öğretmen Paneli `not:` Biçimlendirme Sözdizimi ([`ogretmen/[kod].vue`](../app/pages/ogretmen/[kod].vue))
Paneldeki `notBicimle()` fonksiyonu şu satır başlangıçlarını otomatik renkli kutulara çevirir; yeni derslerde mutlaka bu yapıyı kullan:
- `🎯 ...` → Turkuaz **Amaç kutusu** (bu slayt neyi başarmalı?)
- `🗣️ ...` → Yeşil sol çizgili **Doğrudan Anlatım başlığı** (altında doğrudan sınıfa okunacak akıcı konuşma metni + `1)`, `•`, `-` maddeleri)
- `🌍 ...` → Altın sol çizgili **Gerçek Dünya Vakası başlığı** (tarih, şirket/kişi ve somut sonuçla hikâye)
- `💡 ...`, `🧠 ...`, `🔥 ...`, `⚠️ ...` → Sarı **İpucu / Kritik Soru / Dikkat kutusu**
- `📌 ...`, `🐧 ...`, `💻 ...`, `🕵️ ...` → Mor **Canlı Etkinlik Yönetim kutusu** (öğretmenin hangi panel düğmesine ne zaman basacağı ve pedagojik püf noktası)
- Satır içi `**kalın**` ve `` `kod` `` her blokta ve paragrafta işlenir.

---

## 7. Özel Sahne (`tur: ozel`) Geliştirme Rehberi

Platformdaki `sahneler/<ad>/` uygulamaları iframe içinde açılır ve `/ders-sdk.js` aracılığıyla `postMessage` üzerinden odayla haberleşir.

### A. Mimari Seçim Tablosu
- **Sadece Görsel / Senkron Sunum (ör. `katmanlar`, `harita`):** Yalnızca `index.html` (+ varsa `ogrenci.html`). İstersen `ayar` ile YAML'dan özelleştir.
- **Sunucusuz İstemci Yayını (ör. `ag-alfabesi`):** `sunucu.mjs` yok; YAML'da `ogrenciYayini: true` açılırsa `ders.gonder(veri, hedef)` ile öğrenciler arası/sahneye olay akar. `puan: N` verilirse öğrenci kendine toplam en fazla `N` puan verebilir (`ders.puan(n)`).
- **Sunuculu Anti-Hile Laboratuvarı / Oyun (ör. `kaba-kuvvet`, `sandbox-sablon`, `sql-lab`, `ddos-lab`, `soc-dfir-lab`):** `sunucu.mjs` dosyası vardır. Tüm doğrular ve puan kuralları sunucuda çalışır; öğrenci manipülasyonu imkânsızdır.

### B. İstemci SDK (`public/ders-sdk.js`) Tam API
HTML dosyasının sonuna `<script src="/ders-sdk.js"></script>` ekle; global `ders` nesnesi oluşur:

| API | Rol / Açıklama |
|---|---|
| `ders.ben` | `{ rol: 'ogretmen' \| 'sahne' \| 'ogrenci', id, ad, grup }` |
| `ders.ayar` | `ders.yaml`'daki `ayar` nesnesi (`{}`) |
| `ders.ortak` | Odanın bu etkinlikteki paylaşılan durumu (`{}`) |
| `ders.kendi` | O öğrencinin kişisel durumu (`{}`) |
| `ders.kisiler` | Öğretmen/sahne için tüm öğrenciler: `{ [id]: { ad, grup, kendi } }` |
| `ders.bagli` | Canlı odaya bağlıysa `true`; `/sun` veya önizlemede `false` |
| `ders.onizleme` | Panelin küçük monitör önizlemelerinde `true` (`gonder/kaydet/puan` sunucuya gitmez) |
| `ders.hazir(fn)` | İlk durum geldiğinde 1 kez çağrılır |
| `ders.degisince(fn)` | `ortak` veya `kendi` her güncellendiğinde çağrılır (ilk durum dahil) |
| `ders.dinle(fn)` | Anlık olaylar: `fn(veri, kimden)` |
| `ders.komut(fn)` | Panel özel düğmeleri tıklandığında: `fn(komut, veri)` |
| `ders.gonder(veri, hedef?)` | Olay gönder (`hedef`: `'herkes'`, `'ogretmen'`, `{ grup }`, `{ kisi }`; öğrencide varsayılan `'ogretmen'`) |
| `ders.kaydet(veri)` | Öğrencinin `kendi` nesnesini günceller (sunucu nesne birleştirir veya `sunucu.mjs` `kaydet` kancası işler) |
| `ders.ortakYaz(veri)` | Sadece öğretmen/sahne: `ortak` nesnesini birleştirerek günceller |
| `ders.puan(n, kime?)` | Öğrenci kendine (`sunucu.mjs` yoksa `s.puan` sınırına kadar), öğretmen `kime` (`ogrenciId`) puanı ekler |

### C. Sunucu Modülü (`sunucu.mjs`) Tam API
ESM formatında `export default { ... }` dışa aktarılır; değişikliklerde **oda açılırken / "↻ Ders" ile** (`?v=mtimeMs` cache-busting) otomatik yeniden yüklenir:

```js
export default {
  baslat(ctx) {},                        // İlk açılış + "Sıfırla"
  mesaj(ctx, veri, kimden, hedef) {},    // Öğrenci/öğretmen ders.gonder(...)
  kaydet(ctx, veri, kimden) {},          // Opsiyonel: ders.kaydet(...) override
  komut(ctx, komut, veri) {},            // Panel düğmeleri & Sandbox bar komutları
  ayrildi(ctx, ogrenciId) {},            // Opsiyonel: öğrenci odadan atıldığında temizlik
}
```

**`ctx` Nesnesi Özellikleri (`oda.ts` → `ozelBaglam`):**
- `ctx.ayar`: YAML'daki `ayar` (salt okunur kopya gibi kullan)
- `ctx.gizli`: YAML'daki `gizli` başlangıcıyla (`structuredClone`) açılır; **hiçbir istemciye gönderilmez!**
- `ctx.ortak`: Herkese giden ortak durum (JSON serileştirilebilir olmalı; `Set`/`Map` koyma, `Set`/`Map`'leri `ctx.gizli`'de tut!)
- `ctx.kisisel(id)`: Yalnızca o öğrenciye (ve öğretmen/sahne `kisiler` haritasına) giden kişisel nesne
- `ctx.ogrenciler()`: `[{ id, ad, grup, cevrimici, puan }]`
- `ctx.gonder(hedef, veri)`: `'herkes' | 'ogretmen' | { grup } | { kisi }` hedefine tek seferlik olay yollar
- `ctx.puan(id, n)`: Öğrencinin toplam puanını ve etkinlik puan kaydını günceller (sıfırlamada otomatik geri alınır!)
- `ctx.grupAta(id, grup)`: Öğrenciyi gruba atar (`takim-sec` gibi takım oyunları için)
- `ctx.simdi()`: `Date.now()`
- `ctx.yenile()`: `setInterval` / asenkron değişiklik sonrası tüm bağlantılara durum yayar (`kirlet`)

### D. Platformdaki Otomatik Panel Özellikleri
1. **Otomatik `🐳 Sandbox` Kontrol Çubuğu (`Etkinlik.vue`):**
   `ctx.ortak.konteyner = { ad: 'lab-adi', durum: 'kapali' | 'acik' | 'coktu' }` tanımlarsanız öğretmen panelinde otomatik **▶ Aç (Herkese Erişim Ver)**, **↻ Restart** ve **⏹ Kapat** düğmeleri çıkar ve tıklandığında `sunucu.mjs` `komut()` fonksiyonuna sırasıyla `'konteyner-ac'`, `'konteyner-restart'`, `'konteyner-kapat'` gönderir!
2. **Otomatik `◆ Diyagram` Düğmesi (`ogretmen/[kod].vue`):**
   Dersin `sahneler/harita/index.html` klasörü varsa öğretmen paneli üst çubuğunda her zaman açıp kapatılabilen **◆ Diyagram** katmanı düğmesi belirir. Ayrıca ders içinde `{ tur: ozel, ad: harita, ayar: { odak: "..." } }` olarak da kullanılabilir.
3. **Panel Özel Düğmeleri (`panel:`):**
   YAML'da `panel: [{ ad: "🛡️ Korumayı Aç", komut: "koruma", veri?: ... }]` tanımlandığında panelde doğrudan düğmeler oluşur.
4. **Otomatik Interval Temizliği (`ozelDurdur`):**
   `sunucu.mjs` içinde `setInterval` açarsanız dönüş değerini `ctx.gizli.dongu` içine kaydedin (ve `sifirla`/`baslat` içinde öncekini `clearInterval` edin). Oda kapandığında veya sıfırlandığında platform `ctx.gizli.dongu` varsa otomatik temizler! (Başka isimde timer tutarsanız temizlenmeden sızabilir.)

### E. Özel Sahne Tasarım & Güvenlik Zorunlulukları
1. **XSS Yasaktır:** Öğrenci adını (`kimden.ad`) veya öğrencinin yazdığı serbest girdileri projeksiyonda/ekranda asla `innerHTML` içine koyma; her zaman `textContent` veya `createElement` kullan!
2. **Rol ve Durum Kontrolü:** `mesaj(ctx, veri, kimden)` içinde `if (kimden.rol !== 'ogrenci') return` kontrolünü yap; girdi türlerini/uzunluklarını doğrulayıp `slice()` ile kırp (Sunucu WebSocket limiti: `ozel` mesajı max 32 KB, öğrenci hız sınırı ~15 mesaj/sn).
3. **Önizleme ve `/sun` Uyumu:** `ders.bagli === false` veya `window.parent === window` iken sahne boş beyaz ekran vermemeli; `ders.ayar` ve varsayılan örnek metinlerle düzgün çizilmelidir (`if (window.parent === window) ciz()`).
4. **Ölçekleme ve Mobil Uyum:**
   - `index.html` (Projeksiyon): `16:9` ekrana göre `vmin`/`vmax`/`vw`/`vh` veya `cqw`/`cqh` kullan, kaydırma çubuğu (`overflow: hidden`) çıkarma. Aynı dosya `Monitor.vue` içindeki küçük `16:9` panel önizlemesinde de okunur olmalıdır.
   - `ogrenci.html` (Telefon): `max-width: 28rem..30rem`, dokunmaya uygun `min-height: 3rem` butonlar, `rem` birimleri kullan.
5. **Klavye Odağı (`keydown`) İletimi:** Projeksiyon sahnesine (`index.html` veya `harita/index.html`) tıklandığında tarayıcı odağı iframe'e geçer ve öğretmenin ok tuşları yakalanamayabilir. `index.html` içinde `keydown` dinleyip `window.parent.dispatchEvent(new KeyboardEvent('keydown', ...))` ile üst pencereye ilet (örnek: `ornek-ders/sahneler/harita/index.html` ve `sandbox-sablon/index.html`).
6. **Görsel Tema Tutarlılığı:** Koyu tema renk değişkenlerini kullan: `--zemin: #0c1117`, `--yuzey: #151c25`, `--cizgi: #263241`, `--metin: #e6edf3`, `--soluk: #8b98a8`, `--vurgu: #3dd6c6`, `--hata: #ff6b6b`, `--basari: #4ade80`, `--uyari: #fbbf24`.

---

## 8. Doğrulama Kontrol Listesi (Ders Ürettikten Sonra Zorunlu)

Bir dersi oluşturduktan veya düzenledikten sonra şu doğrulamaları mutlaka yap:

1. **Şema ve YAML Yükleme Kontrolü:** Öğretmen girişi yapıp `GET /api/dersler/<ders-id>` (HTTP 200 dönmeli) ve `GET /api/dersler` (`hata` alanı olmamalı) uçlarını kontrol et; veya proje kök dizininde sunucu çalışıyorken `POST /api/odalar` ile test odası açıp kapat.
2. **Medya ve Özel Sahne Doğrulaması:** YAML içindeki her `medya/...` dosyasının diskte var olduğunu, her `tur: ozel` sahnenin `sahneler/<ad>/index.html` (veya `ogrenci.html`) içerdiğini doğrula.
3. **Sır Sızıntısı Kontrolü:** Öğrenci durumundaki `yuz.sahne` (`dogru`, `cevap`, `bolgeler`, `gizli` yok!) ve `ozel.ortak` / `ozel.kendi` nesnelerinde doğru cevap veya gizli anahtar bulunmadığını doğrula.
4. **Çift Ekran & `/sun` Testi:** Panel + Projeksiyon (`/sahne/<kod>`) + mobil boyutlu öğrenci sekmesi (`/oda/<kod>`) ve odasız sunumda (`/sun/<ders-id>`) akışı kontrol et.
5. **Örnek Şablon Referansı:** Yeni özel sahneye ihtiyacın olursa [`ornek-ders/sahneler/sandbox-sablon/`](ornek-ders/sahneler/sandbox-sablon/sunucu.mjs) klasörünü kopyalayarak başla.
