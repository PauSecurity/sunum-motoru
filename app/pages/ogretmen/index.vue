<script setup lang="ts">
import type { DersOzeti } from '#shared/ders'

useHead({ title: 'Öğretmen' })

const durum = ref<{ giris: boolean; sifreAyarli: boolean } | null>(null)
const sifre = ref('')
const hata = ref<string | null>(null)
const dersler = ref<DersOzeti[]>([])
const odalar = ref<{ kod: string; dersAd: string; ogrenciSayisi: number; olusturma: number }[]>([])
const yukleniyor = ref(false)

const duzenAdi: Record<string, string> = {
  sunum: 'Sadece sunum',
  'ortak-ekran': 'Ortak ekran',
  'ayri-ekranlar': 'Ayrı ekranlar',
}

async function kontrol() {
  const d = await $fetch('/api/ogretmen/ben')
  durum.value = d
  if (d.giris) await yenile()
}

async function yenile() {
  yukleniyor.value = true
  try {
    const [d, o] = await Promise.all([
      $fetch<{ dersler: DersOzeti[] }>('/api/dersler'),
      $fetch<{ odalar: typeof odalar.value }>('/api/odalar'),
    ])
    dersler.value = d.dersler
    odalar.value = o.odalar
  } finally {
    yukleniyor.value = false
  }
}

async function girisYap() {
  hata.value = null
  try {
    await $fetch('/api/ogretmen/giris', { method: 'POST', body: { sifre: sifre.value } })
    sifre.value = ''
    await kontrol()
  } catch (e: any) {
    hata.value = e?.data?.message ?? 'Giriş yapılamadı'
  }
}

async function cikis() {
  await $fetch('/api/ogretmen/cikis', { method: 'POST' })
  await kontrol()
}

async function odaAc(dersId: string) {
  hata.value = null
  try {
    const r = await $fetch<{ kod: string }>('/api/odalar', { method: 'POST', body: { dersId } })
    await navigateTo(`/ogretmen/${r.kod}`)
  } catch (e: any) {
    hata.value = e?.data?.message ?? 'Oda açılamadı'
  }
}

async function odayiKapat(kod: string, ogrenciSayisi: number) {
  const uyari =
    `${kod} odası kapansın mı?\n\nBağlı ${ogrenciSayisi} öğrencinin bağlantısı kesilir ve oda sonuçları silinir.` +
    `\nÖnce "Sonuçları indir" istersen panelden indirebilirsin.`
  if (!confirm(uyari)) return
  hata.value = null
  try {
    await $fetch(`/api/odalar/${kod}`, { method: 'DELETE' })
    await yenile()
  } catch (e: any) {
    hata.value = e?.data?.message ?? 'Oda kapatılamadı'
  }
}

async function yeniDers() {
  const ad = prompt('Yeni dersin adı:')?.trim()
  if (!ad) return
  hata.value = null
  try {
    const r = await $fetch<{ id: string }>('/api/dersler', { method: 'POST', body: { ad } })
    await navigateTo(`/ogretmen/duzenle/${r.id}`)
  } catch (e: any) {
    hata.value = e?.data?.message ?? 'Ders oluşturulamadı'
  }
}

onMounted(kontrol)
</script>

<template>
  <main class="ogretmen">
    <header class="baslik">
      <NuxtLink to="/" class="soluk geri">← Ana sayfa</NuxtLink>
      <h1>Öğretmen</h1>
      <button v-if="durum?.giris" class="dugme dugme--hayalet dugme--kucuk" @click="cikis">Çıkış</button>
    </header>

    <p v-if="!durum" class="soluk">Yükleniyor…</p>

    <form v-else-if="!durum.giris" class="kart giris" @submit.prevent="girisYap">
      <h2>Giriş</h2>
      <p v-if="!durum.sifreAyarli" class="hata-metni">
        Sunucuda şifre ayarlanmamış. <code>.env</code> dosyasına <code>NUXT_OGRETMEN_SIFRE=…</code> ekleyip yeniden başlat.
      </p>
      <input v-model="sifre" type="password" class="girdi" placeholder="Şifre" autocomplete="current-password" autofocus>
      <p v-if="hata" class="hata-metni">{{ hata }}</p>
      <button class="dugme dugme--ana" :disabled="!sifre">Giriş yap</button>
    </form>

    <template v-else>
      <section v-if="odalar.length">
        <h2>Açık odalar</h2>
        <div class="izgara">
          <div v-for="o in odalar" :key="o.kod" class="kart oda">
            <div>
              <p class="kod mono">{{ o.kod }}</p>
              <p>{{ o.dersAd }}</p>
              <p class="soluk kucuk">{{ o.ogrenciSayisi }} öğrenci · {{ new Date(o.olusturma).toLocaleTimeString('tr') }}</p>
            </div>
            <div class="dugmeler">
              <NuxtLink :to="`/ogretmen/${o.kod}`" class="dugme dugme--ana dugme--kucuk">Panel</NuxtLink>
              <a :href="`/sahne/${o.kod}`" target="_blank" class="dugme dugme--kucuk">Sahne</a>
              <button class="dugme dugme--kucuk dugme--tehlike" title="Odayı kapat" @click="odayiKapat(o.kod, o.ogrenciSayisi)">Kapat</button>
            </div>
          </div>
        </div>
      </section>

      <section>
        <div class="bolum-baslik">
          <h2>Dersler</h2>
          <div class="dugmeler">
            <button class="dugme dugme--kucuk" @click="yeniDers">+ Yeni ders</button>
            <button class="dugme dugme--hayalet dugme--kucuk" :disabled="yukleniyor" @click="yenile">↻ Yeniden yükle</button>
          </div>
        </div>
        <p v-if="hata" class="hata-metni">{{ hata }}</p>
        <p v-if="!dersler.length && !yukleniyor" class="soluk">
          <code>dersler/</code> klasöründe ders yok. Rehber: <code>dersler/README.md</code>
        </p>
        <div class="izgara">
          <article v-for="d in dersler" :key="d.id" class="kart ders" :class="{ hatali: d.hata }">
            <h3>{{ d.ad }}</h3>
            <p v-if="d.aciklama" class="soluk">{{ d.aciklama }}</p>
            <pre v-if="d.hata" class="hata-kutu">{{ d.hata }}</pre>
            <p v-else class="etiketler">
              <span class="etiket">{{ duzenAdi[d.duzen] }}</span>
              <span class="etiket">{{ d.adimSayisi }} adım</span>
            </p>
            <div v-if="!d.hata" class="dugmeler">
              <NuxtLink :to="`/sun/${d.id}`" class="dugme dugme--kucuk">▶ Sun</NuxtLink>
              <NuxtLink :to="`/ogretmen/duzenle/${d.id}`" class="dugme dugme--kucuk dugme--hayalet" title="Dersi düzenle">✎ Düzenle</NuxtLink>
              <button v-if="d.duzen !== 'sunum'" class="dugme dugme--ana dugme--kucuk" @click="odaAc(d.id)">Oda aç</button>
              <button v-else class="dugme dugme--hayalet dugme--kucuk" title="Sunum dersi de canlı odada açılabilir" @click="odaAc(d.id)">Oda aç</button>
            </div>
          </article>
        </div>
      </section>
    </template>
  </main>
</template>

<style scoped>
.ogretmen {
  max-width: 64rem;
  margin: 0 auto;
  padding: 2rem 1rem 4rem;
  display: grid;
  gap: 2rem;
}

.baslik {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.baslik h1 {
  flex: 1;
  margin: 0;
}

.geri {
  text-decoration: none;
}

.giris {
  max-width: 24rem;
  display: grid;
  gap: 0.75rem;
  padding: 1.5rem;
}

.giris h2 {
  margin: 0;
}

h2 {
  margin: 0 0 1rem;
  font-size: 1.15rem;
}

.bolum-baslik {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.izgara {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr));
  gap: 1rem;
}

.ders,
.oda {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 1.1rem;
}

.oda {
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  border-color: var(--vurgu);
}

.ders h3,
.ders p,
.oda p {
  margin: 0;
}

.ders.hatali {
  border-color: var(--hata);
}

.kod {
  font-size: 1.75rem;
  color: var(--vurgu);
}

.kucuk {
  font-size: 0.85rem;
}

.etiketler {
  display: flex;
  gap: 0.4rem;
}

.dugmeler {
  display: flex;
  gap: 0.5rem;
  margin-top: auto;
}

.hata-kutu {
  margin: 0;
  padding: 0.6rem;
  white-space: pre-wrap;
  font-size: 0.8rem;
  color: #ffd7d7;
  background: #2a1414;
  border-radius: 6px;
}
</style>
