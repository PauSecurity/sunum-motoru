# Sunum Motor: Canlı ve Etkileşimli Ders Platformu

Öğretmen tek şifreyle oda açar, öğrenciler oda kodu ve adlarıyla katılır. Her ekranda ne görüneceğini
öğretmen canlı yönetir. Dersler kod değil, `dersler/` klasöründeki dosyalardır:
- İnsanlara yönelik ders yazma rehberi: [dersler/README.md](dersler/README.md)
- Kopyalanabilir evrensel ders şablonu: [dersler/ornek-ders/README.md](dersler/ornek-ders/README.md)
- Yapay zekâ ajanları için ders üretim şartnamesi: [dersler/AGENTS.md](dersler/AGENTS.md)

## Tak-Çalıştır Ders Modeli (Ekip Çalışması)

Bu repo **yalnızca platform motorunu** ve **`ornek-ders/` şablonunu** barındırır. `.gitignore` kuralı gereği `dersler/` altına eklediğiniz kendi dersleriniz ve `_memeler/` içindeki medya dosyaları motor reposuna commit'lenmez:

1. **Yeni ders başlat:** `dersler/ornek-ders/` klasörünü kopyalayıp `dersler/<ders-id>/` adıyla yeni bir klasör oluştur (veya arkadaşının paylaştığı ders reposunu doğrudan `dersler/<ders-id>/` içine klonla).
2. **Harici klasör bağla (isteğe bağlı):** `docker-compose.yml` içine `- ../benim-dersim:/app/dersler/benim-dersim` ekleyerek ya da `.env` içinde `NUXT_DERSLER_KLASORU` tanımlayarak dersleri dışarıdan da bağlayabilirsin.
3. **Motoru güncel tut:** Platforma yeni özellik geldiğinde `git pull` çekmen yeterlidir; kendi ders klasörlerin etkilenmez ve repo şişmez.
4. **Meme medyası:** `M` tuşuyla açılan meme görsel/videolarını yerelde `dersler/_memeler/` klasörüne atabilirsin.

## Derste çalıştırma (Docker)

İlk sefer: `.env.example` dosyasını `.env` olarak kopyala, şifreyi ve anahtarı değiştir.

```bash
docker compose up -d --build
```

- Site ve Cloudflare tüneli aynı compose ağında çalışır. Tünel **Quick Tunnel**: hesap ya da token gerekmez,
  cloudflared dışarıya bağlanıp rastgele bir `https://….trycloudflare.com` adresi alır. Site bu adresi
  cloudflared'dan okur; birkaç saniye içinde panelde ve QR'da görünür.
- Bu bilgisayardan: http://localhost:3000
- Ders içeriği klasör olarak bağlı: `dersler/` değişince imajı yeniden kurmaya gerek yok.
- Durdurma: `docker compose down` · Loglar: `docker compose logs -f` · Her şeyi silme: `docker compose down --rmi local`
- Tünel adresi her başlatmada değişir. Okul interneti giderse laptopu telefon hotspot'una bağla; cloudflared yeniden bağlanır (adres değişirse panelde yenisi görünür).

## Dört sunum biçimi

| Durum | Ne yaparsın |
|---|---|
| Etkileşimsiz düz sunum | `/ogretmen` → dersin **▶ Sun** düğmesi. Oda açılmaz. |
| Senin ekranın yansıtılıyor, etkileşimli | **Oda aç** → panelde **Sunum modu**. Ekran temiz sahneye döner, klavyeyle yönetirsin, `Esc` ile panele dönersin. |
| Projeksiyonda ayrı ekran, etkileşimli | **Oda aç** → **Sahne penceresi** → pencereyi projeksiyona taşı, `F`. Panel senin ekranında kalır. |
| Projeksiyon yok, etkileşimli | **Oda aç** → `⋯` menüsünde "Slaytlar öğrencilerin ekranında da görünsün" açık olsun. Her şey telefonlarda. |

## Panel

- **CANLI**: şu an projeksiyonda ve öğrenci telefonlarında olan. **SIRADAKİ**: hazırlanan; her yayından sonra bir sonraki adıma geçer.
- Akışta bir adıma **tıkla** → sıradakine alınır. **Yayınla** (ya da `→`) → yayına gider. **Çift tık** → hemen yayınlar.
- **Kime**: sadece o yayın için. Grup ya da kişi seçilirse projeksiyon ve diğerleri değişmez; yayından sonra yine "Herkes"e döner.
- Etkileşimli adımda aşamalar: **Cevaplanıyor → Sonuçlar → Doğru cevap**. "Sonuçlar" sonuçları projeksiyona (slayt yerine) ve telefonlara getirir.
- Seyrek kullanılanlar (kilit, katılım, meme, sonuç indirme, odayı kapatma) sağ üstteki `⋯` menüsünde.

### Kısayollar

Projeksiyon ekranında (Sahne penceresi ya da Sunum modu) hiçbir düğme görünmez; `H` kısayolları gösterir.

| Tuş | Sahne / Sunum modu | Sun (odasız sunum) |
|---|---|---|
| → / Boşluk / PageDown | Sonraki adım | Sonraki |
| ← / PageUp | Önceki adım | Önceki |
| Home / End | İlk / son | İlk / son |
| Q | Katılım QR'ı | |
| S | Sonuçlar aşaması aç/kapa | |
| C | Doğru cevap aşaması | |
| M | Meme (tekrar basınca kalınan yere döner) | Meme |
| F | Tam ekran | Tam ekran |
| H | Kısayollar | |
| Esc | QR / meme kapat; Sunum modundan panele dön | Meme kapat |

Panelde: `→` Yayınla, `←` önceki adım, `M` meme (bir kutuya yazmıyorken).

## Geliştirme

```bash
npm install
npm run dev                                  # http://localhost:3000
npm run denetle                              # tip denetimi
node scripts/sahte-ogrenciler.mjs            # yük testi (N=80, ADRES=… ile ayarlanır)
```

Önbellek ve geçici dosyalar klasör içinde kalır (`.npm-cache/`, `.gecici/`).

| Nerede | Ne |
|---|---|
| `shared/ders.ts` | Ders dosyası şeması (yeni tür eklerken buradan başla) |
| `shared/protokol.ts` | WebSocket mesajları ve durum tipleri |
| `server/utils/oda.ts` | Oda motoru: hedefleme, etkinlikler, puan, özel sahne kanalı |
| `server/turler/` | Hazır türlerin sunucu mantığı (doğrulama, puan, gizli alanlar) |
| `server/routes/_ws.ts` | WebSocket uç noktası |
| `app/turler/` | Türlerin görünümleri (Sahne / Öğrenci / Panel) |
| `app/pages/` | `/`, `/katil`, `/oda/[kod]`, `/ogretmen`, `/ogretmen/[kod]`, `/sahne/[kod]`, `/sun/[ders]` |
| `public/ders-sdk.js` | Özel sahnelerin SDK'sı |
