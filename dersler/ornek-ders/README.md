# Örnek Ders (Evrensel Ders Şablonu)

Bu klasör (`dersler/ornek-ders/`), platformda **herhangi bir konuda** (siber güvenlik, yazılım, tarih, fen, şirket içi eğitim vb.) yeni bir ders oluşturmak için hazır **başlangıç şablonudur**. Platformun desteklediği **tüm 14 sunum türünü**, **tüm 6 yerleşik etkileşim türünü**, **öğretmen notu biçimlendirmesini** ve **özel HTML/JS/Node sahne kalıplarını** çalışır hâlde gösterir.

## Yeni Bir Ders Nasıl Başlatılır?

1. **Klasörü kopyala:** `dersler/ornek-ders/` klasörünü kopyalayıp adını kendi ders kimliğin yap (küçük harf, rakam, tire; ör. `dersler/python-temelleri/`).
2. **Üst bilgiyi düzenle:** `ders.yaml` içindeki `ad`, `aciklama`, `duzen` ve `puanGoster` ayarlarını güncelle.
3. **Bölümleri yaz:** `bolumler/*.yaml` dosyalarını konuna göre düzenle, çoğalt veya Web Editörü'nden (`/ogretmen` → **✎ Düzenle**) görsel olarak sırala.
4. **Medya ve özel sahneler:** Görselleri/videoları `medya/` altına, etkileşimli HTML/JS uygulamalarını `sahneler/<ad>/` altına koy.
5. **Canlı yenile:** Derleme gerekmez; öğretmen sayfasında **↻ Yeniden yükle** veya açık odada **↻ Ders** düğmesine bas.

## Klasör Düzeni

```text
ornek-ders/
  README.md                  ← Şablon kullanım özeti (bu dosya)
  ders.yaml                  ← Ders üst bilgisi + bölüm dosya sırası (manifest)
  bolumler/
    01-sunum-turleri.yaml    ← Tüm sunum slayt türleri (kapak, liste, akis, kartlar, metin...)
    02-etkilesimler.yaml     ← Tüm canlı etkileşim türleri (anket, soru, acik-uclu, bayrak, isaretle...)
    03-ozel-sahneler.yaml    ← Özel sahne kalıpları (kaba-kuvvet, sandbox-sablon, harita)
    04-kapanis.yaml          ← Sıralama, kapanış ve pasif (taslak) adım örneği
  medya/
    sistem-haritasi.svg      ← Metin/görsel slaytları için örnek şema
    oltalama-epostasi.svg    ← "isaretle" (görsel üstü işaretleme) örneği
  sahneler/
    harita/                  ← Varsa üst barda otomatik "◆ Diyagram" düğmesi çıkar!
    kaba-kuvvet/             ← Çok oyunculu yarışma özel sahnesi örneği
    sandbox-sablon/          ← Yeni özel sahne yazmak için kopyala-başla şablonu (🐳 Sandbox + ayar/gizli)
```

> **Yapay zekâ ajanları için teknik şartname ve tam şema kuralları:** [`../AGENTS.md`](../AGENTS.md)
> **Genel platform ve kurulum rehberi:** [`../README.md`](../README.md)
