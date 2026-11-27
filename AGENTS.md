# AGENTS.md: Canlı ders platformu

Bu dosya, bu projede çalışacak kodlama ajanları (Claude Code, Codex, Cursor…) içindir.
İnsanlara yönelik kullanım: `README.md`. Ders içeriği yazma rehberi: `dersler/README.md`.

## Proje ne?

Herhangi bir konu için kullanılabilen canlı, etkileşimli bir ders ve sunum platformu (**Sunum Motor**). Öğretmen tek şifreyle oda açar,
öğrenciler 4 haneli oda koduyla telefon ya da bilgisayardan katılır. Projeksiyonda ve her öğrencinin
ekranında ne görüneceğini öğretmen canlı yönetir.

Bu repo **tak-çalıştır motor reposudur**: `.gitignore` gereği `dersler/*` yoksayılır; repoda yalnızca `dersler/ornek-ders/` şablonu, `dersler/README.md`, `dersler/AGENTS.md` ve boş `dersler/_memeler/.gitkeep` tutulur. Gerçek dersler yerelde `dersler/<ders-id>/` altına (ya da ayrı ders repolarına) konur.

Sahibinin kararları (değiştirmeden önce sor):

- **Kahoot değil.** Slayt, video, soru, oyun ve yarışma karışık kullanılır; aynı anda farklı kişilere farklı
  içerik gidebilir. Puan ve sıralama sadece öğretmenin açtığı yerlerde olur.
- **Platform ve içerik ayrı.** Dersler `dersler/` altında YAML ve HTML/JS dosyalarıdır, derleme gerektirmez.
  Ders içeriğini platform koduna gömme. Yeni ihtiyaç ya hazır tür olur ya da özel sahne olur.
  Ders içeriği / özel sahne yazarken mutlaka [`dersler/AGENTS.md`](dersler/AGENTS.md) rehberini oku.
- **Dört sunum biçimi:** (1) odasız düz sunum `/sun`, (2) öğretmenin kendi ekranı yansıtılıyor → panelde
  "Sunum modu", (3) projeksiyonda ayrı pencere `/sahne/[kod]`, (4) projeksiyon yok, slaytlar telefonlarda.
- **İzlenen ekran ile yöneten ekran asla karışmaz.** Projeksiyon ekranında (SahneEkrani) düğme yoktur;
  sadece klavye. Panel "CANLI / SIRADAKİ" mantığıyla çalışır: tıklamak hazırlar, "Yayınla" gönderir.
- **Tek oturum.** Kalıcı veri yok; her şey bellekte, oda kapanınca biter. Veritabanı ekleme.
- **Barındırma:** Docker Compose (`site` + `tunel`), öğretmenin laptopunda. Tünel Cloudflare **Quick Tunnel**
  (token/hesap yok, adres her başlatmada değişir). Bulut sunucu yok.
- **Her şey proje klasöründe kalır.** Global kurulum yapma, sistem geçici klasörlerini kullanma.
  npm önbelleği `.npmrc` ile `.npm-cache/`, geçici dosyalar `.gecici/` (ikisi de gitignore'da).

## Teknoloji

Nuxt 4 (SPA, `ssr: false`) + Nitro 2 + Vue 3, TypeScript. Gerçek zamanlı iletişim Nitro'nun yerleşik
WebSocket desteğiyle (crossws, `nitro.experimental.websocket`). Ek bağımlılıklar: `zod` (v4, Türkçe hata
mesajları), `yaml`, `marked`, `qrcode`. UI kütüphanesi yok; stiller `app/assets/css/main.css` ve scoped CSS.

## Mimari

```
tarayıcı ──WS /_ws──▶ server/routes/_ws.ts ──▶ server/utils/oda.ts (oda motoru, bellekte)
                                                  │  her değişiklikte kirlet(oda)
                                                  ▼
                          40 ms sonra her bağlantıya rolüne göre TAM durum (fark değil)
```

- **Sunucu tek doğruluk kaynağı.** İstemciler durum tutmaz, gelen anlık görüntüyü gösterir. Kopan istemci
  geri gelince güncel durumu alır. Durumu değiştiren her kod yolunun sonunda `kirlet(oda)` çağrılmalı.
- **Roller:** `ogretmen` (panel), `sahne` (projeksiyon), `ogrenci`. Öğretmen ve sahne imzalı `og` çereziyle,
  öğrenci `merhaba` mesajındaki `id + gizli` ile doğrulanır.
- **Adım iki yüzlüdür:** `sahne` (projeksiyon) ve `ogrenci` (telefon). Biri yoksa kurallar
  `shared/ders.ts` → `sahneYuzu`, `etkinlikSahnesi` ve `oda.ts` → `yayinCoz` içinde.
- **Hedefleme:** `herkes` yayını + grup/kişi yayınları. Öncelik kişi > grup > herkes (`ogrenciYayini`).
  Herkese yayın grup ve kişi yayınlarını temizler.
- **Etkinlik:** cevap toplanan her şey. Kimliği adımın `id`'si (ya da `anlik-N`). Aşama alanı:
  `cevap → sonuc → aciklama` (`asamaUygula`), alttaki `acik / sonucGoster / sahnede / gosterildi`
  bayraklarını birlikte ayarlar.
- **Özel sahne:** `dersler/<ders>/sahneler/<ad>/` altındaki HTML iframe'de açılır, `public/ders-sdk.js` ile
  `postMessage` üzerinden `OzelSahne.vue`'ya, oradan WS'ye bağlanır. İsteğe bağlı `sunucu.mjs` sunucuda
  çalışır (`ozelModulleriYukle`, `ozelBaglam`).

## Dosya haritası

| Yol | Ne |
|---|---|
| `shared/ders.ts` | Ders/sahne zod şeması, tipler, yüz kuralları. **Yeni tür buradan başlar.** |
| `shared/protokol.ts` | WS mesajları, öğretmen komutları, rol başına durum tipleri |
| `server/utils/oda.ts` | Oda motoru: yaşam döngüsü, yayın/hedefleme, durum üretimi, komutlar, cevaplar, özel sahne kanalı |
| `server/turler/index.ts` | Hazır türlerin sunucu mantığı: cevap doğrulama, puan, özet, **gizli alan ayıklama** |
| `server/utils/dersler.ts` | `dersler/` okuma, doğrulama, medya yollarını çözme, `sunucu.mjs` yükleme |
| `server/utils/imza.ts` | HMAC imzalı çerezler, sabit zamanlı karşılaştırma, hız sınırı |
| `server/utils/tunel.ts` | cloudflared `/quicktunnel` ucundan herkese açık adresi okur |
| `server/routes/_ws.ts` | WS uç noktası, `merhaba` ile rol doğrulama |
| `server/routes/ders-dosya/[...yol].get.ts` | Ders medyası ve sahne dosyaları (Range destekli, erişim kontrollü) |
| `server/api/**` | Giriş, ders listesi, oda açma, katılım, sonuç indirme |
| `app/composables/useOda.ts` | WS istemcisi: yeniden bağlanma, nabız, `provide` ile olay kanalı |
| `app/turler/` | Tür görünümleri: `<tur>/Sahne.vue`, `Ogrenci.vue`, `Panel.vue`, kayıt `index.ts`, sunum türleri `Sunum.vue` |
| `app/components/SahneGoster.vue` | Projeksiyon yüzünü çizer (sahne, sunum modu, panel önizlemesi) |
| `app/components/SahneEkrani.vue` | Projeksiyon ekranı: SahneGoster + klavye + QR/meme katmanları, düğmesiz |
| `app/components/OgrenciGoster.vue` | Öğrenci yüzünü çizer; `CihazOnizleme.vue` bunu panelde küçültür |
| `app/components/panel/*` | Panel parçaları: `Akis`, `Monitor`, `Etkinlik`, `Anlik`, `Ogrenciler` |
| `app/pages/` | `/` landing, `/katil`, `/oda/[kod]` öğrenci, `/ogretmen` giriş + dersler, `/ogretmen/[kod]` panel, `/sahne/[kod]`, `/sun/[ders]` |
| `dersler/` | İçerik klasörü. Repoda `ornek-ders` (evrensel şablon), `AGENTS.md`, `README.md` ve `_memeler/.gitkeep` izlenir; diğer ders klasörleri `.gitignore` ile yerel/ayrı tutulur |
| `scripts/sahte-ogrenciler.mjs` | Yük testi: N sahte öğrenci, tüm adımları gezer |

## Yeni hazır tür eklemek

1. `shared/ders.ts`: `sahneSemasi` içine `z.strictObject`; cevap topluyorsa `etkilesimliTurler`'e ekle.
2. `server/turler/index.ts`: `cevap`, `ozet`, gerekirse `aciklama`, `geriBildirim`, **`gizle`**.
3. `app/turler/<tur>/`: `Sahne.vue` (projeksiyon, `cq` birimleri), `Ogrenci.vue` (dokunmatik, `rem`), `Panel.vue`.
4. `app/turler/index.ts`: üç kayda ekle; doğru cevabı olan türse `aciklamaliTurler`'e de ekle.
5. `dersler/README.md` ve `dersler/ornek-ders/ders.yaml` içine örnek ekle.

Tek seferlik, derse özgü bir şeyse tür ekleme; özel sahne yaz (`dersler/README.md` → "Özel sahne").

## Kurallar

- **Adlandırma Türkçe** (ASCII'ye yakın: `ogrenci`, `sahne`, `etkinlik`, `kirlet`). Yorumlar Türkçe ve kısa.
  Arayüz metinleri Türkçe. Çevredeki kodun üslubunu koru.
- **Güvenlik bu dersin konusu; öğrenciler DevTools açacak.**
  - Doğru cevaplar, bölgeler, oyun sırları öğrenciye **asla** gitmez: türlerde `gizle`, özel sahnede
    `ctx.gizli` / `sunucu.mjs`. Yeni alan eklerken öğrenci durumunda sızmadığını kontrol et.
  - Öğrenci girdisini `v-html` ile basma; `adTemizle` / `kes` ile temizle, uzunluk sınırı koy.
  - Öğrenci sadece kendisine o an gösterilen etkinliğe cevap verebilir (`cevapAl` içindeki kontrol).
  - `ders.yaml` ve `sunucu.*` dosyaları dosya rotasından servis edilmez; bu kontrolü gevşetme.
- **Projeksiyon ekranına düğme ekleme.** Yeni kontrol panelde ya da klavye kısayolu olarak gelir.
- **Projeksiyon içeriği `cq` birimleriyle ölçeklenir** (`.sahne-kutu` bir size container). Aynı bileşen
  projeksiyonda, telefonda ve panel önizlemesinde çalışmalı; sahne bileşenlerinde sabit `rem` alt sınırı koyma.
- **Hız sınırları geniş tutulmalı:** okulda tüm sınıf tek bir NAT IP'si arkasında olabilir.

## Komutlar

Proje kök dizininde çalıştır:

```bash
npm install                                   # önbellek .npm-cache/ altına gider
npm run dev                                   # http://localhost:3000
npm run denetle                               # nuxt typecheck (vue-tsc); değişiklikten sonra çalıştır
npm run build && npm run preview              # üretim derlemesi (.env'i okur)
node scripts/sahte-ogrenciler.mjs             # yük testi; N=80, ADRES=..., DERS=ornek-ders
docker compose up -d --build                  # derste: site + Cloudflare Quick Tunnel
docker compose down
```

`.env` gerekir (`.env.example`'a bak): `NUXT_OGRETMEN_SIFRE`, `NUXT_OTURUM_ANAHTARI`.
Bu dosyayı commit'leme, içeriğini sohbete yazma.

## Doğrulama

Değişiklikten sonra en azından:

1. `npm run denetle` temiz olmalı.
2. Tarayıcıda panel + sahne + mobil boyutta bir öğrenci sekmesiyle değişen akışı uçtan uca dene.
3. Sunucu tarafı değiştiyse yük testini çalıştır (80 öğrencide adım yayılması ~60 ms, öğrenci başına ~20 KB).
4. Öğrenciye giden WS mesajlarında doğru cevap ya da gizli alan olmadığını kontrol et.

## Bilinen tuzaklar

- **Dev sunucusunda sunucu kodu değişince Nitro worker'ı yeniden başlar ve odalar kaybolur**
  (bellekte tutuluyor). Eski sekmeler bir süre eski worker'a bağlı kalabilir; test için oda yeniden aç.
  Üretimde bu sorun yok.
- **Arka plan sekmesi:** tarayıcı arka plandaki sekmede animasyonları durdurduğu için `<Transition>`
  takılı görünebilir. Hata sanma, sekmeyi öne al.
- **cloudflared `/quicktunnel` ucu `text/plain` döner;** `$fetch` JSON'u çözmez, `fetch` + `JSON.parse` kullanılıyor.
- **Cloudflare, istemcinin gönderdiği `cf-connecting-ip` başlığını reddeder** (HTML hata sayfası döner).
  Yük testi bu başlığı sadece yerel adreste gönderir.
- **`typescript` 5.9'a sabitli:** vue-tsc daha yeni TypeScript ile çalışmıyor.
- **YAML'da sayı gibi görünen metinler** (`12345678`) sayı okunur; şemadaki `yazi` bunları metne çevirir.
- Hata mesajları `createError({ message })` ile verilir, istemci `e.data.message` okur (`statusMessage` değil).
- Ders adımının etkinlik kimliği adımın `id`'sidir; adım sırası değişse de cevaplar kaybolmasın diye
  önemli adımlara `ders.yaml`'da sabit `id` verilebilir.

## Durum ve açık işler

- Yeni ders içerikleri `dersler/ornek-ders/` şablonu kopyalanarak ve `dersler/AGENTS.md` rehberi izlenerek oluşturulur.
- Gerçek telefonlarla (iOS dahil, mobil veri ve Wi-Fi) tünel üzerinden test sürekli doğrulanmalıdır.
- Panelde sadece bir kişiye/gruba giden etkinliğin kartı kime gittiğini göstermiyor (öğrenci listesinde görünüyor).
