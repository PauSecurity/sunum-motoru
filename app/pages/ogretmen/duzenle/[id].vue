<script setup lang="ts">
import type { DersKaynak } from '#shared/ders'
import { duzenler } from '#shared/ders'

// Ders düzenleme ekranı: ham kaynağı okur, bölüm/adım düzenler, bölüm dosyalarına yazar.
const route = useRoute()
const id = computed(() => String(route.params.id))
useHead({ title: 'Ders düzenle' })

const kaynak = ref<DersKaynak | null>(null)
const yukleniyor = ref(true)
const hata = ref<string | null>(null)
const kaydHata = ref<string | null>(null)
const kaydediliyor = ref(false)
const kaydedilen = ref('') // son kaydedilen halin JSON'u (kirli takibi)

const duzenAd: Record<string, string> = {
  sunum: 'Sadece sunum (odasız)',
  'ortak-ekran': 'Ortak ekran',
  'ayri-ekranlar': 'Ayrı ekranlar',
}

const kirli = computed(() => !!kaynak.value && JSON.stringify(kaynak.value) !== kaydedilen.value)
const toplamAdim = computed(() => kaynak.value?.bolumler.reduce((t, b) => t + b.adimlar.length, 0) ?? 0)

// Kararlı v-for anahtarları (veriyi kirletmeden): nesne kimliğine göre sayı.
const anahtarlar = new WeakMap<object, number>()
let sira = 0
function anahtar(o: object) {
  let k = anahtarlar.get(o)
  if (!k) { k = ++sira; anahtarlar.set(o, k) }
  return k
}

async function yukle() {
  yukleniyor.value = true
  hata.value = null
  try {
    const r = await $fetch<{ kaynak: DersKaynak }>(`/api/dersler/${id.value}/kaynak`)
    kaynak.value = r.kaynak
    kaydedilen.value = JSON.stringify(r.kaynak)
  } catch (e: any) {
    if (e?.statusCode === 401) return navigateTo('/ogretmen')
    hata.value = e?.data?.message ?? 'Ders yüklenemedi'
  } finally {
    yukleniyor.value = false
  }
}

async function kaydet() {
  if (!kaynak.value) return
  kaydediliyor.value = true
  kaydHata.value = null
  try {
    await $fetch(`/api/dersler/${id.value}/kaynak`, { method: 'PUT', body: { kaynak: kaynak.value } })
    kaydedilen.value = JSON.stringify(kaynak.value)
  } catch (e: any) {
    kaydHata.value = e?.data?.message ?? 'Kaydedilemedi'
  } finally {
    kaydediliyor.value = false
  }
}

// --- Dizi yardımcıları ---
function tasi<T>(a: T[], i: number, yon: -1 | 1) {
  const j = i + yon
  if (j < 0 || j >= a.length) return
  const t = a[i]!
  a[i] = a[j]!
  a[j] = t
}
function klonla<T>(o: T): T {
  return JSON.parse(JSON.stringify(o))
}

// Bölüm
function bolumEkle() {
  kaynak.value!.bolumler.push({
    dosya: null,
    ad: 'Yeni bölüm',
    adimlar: [{ sahne: { tur: 'baslik', baslik: 'Başlık' } }],
  })
}
function bolumSil(i: number) {
  const b = kaynak.value!.bolumler[i]!
  if (!confirm(`"${b.ad}" bölümü ve ${b.adimlar.length} adımı silinsin mi?`)) return
  kaynak.value!.bolumler.splice(i, 1)
}

// Adım
function adimEkle(bi: number, nereye?: number) {
  const yeni = { sahne: { tur: 'baslik' as const, baslik: 'Başlık' } }
  const liste = kaynak.value!.bolumler[bi]!.adimlar
  if (nereye === undefined) liste.push(yeni)
  else liste.splice(nereye, 0, yeni)
}
function adimBolumeTasi(bi: number, ai: number, hedefBi: number) {
  if (bi === hedefBi || !kaynak.value) return
  const x = kaynak.value.bolumler[bi]!.adimlar.splice(ai, 1)[0]
  if (x) kaynak.value.bolumler[hedefBi]!.adimlar.push(x)
}
function adimSil(bi: number, ai: number) {
  if (!confirm(`${ai + 1}. adım silinsin mi?`)) return
  kaynak.value!.bolumler[bi]!.adimlar.splice(ai, 1)
}
function adimKopyala(bi: number, ai: number) {
  const a = klonla(kaynak.value!.bolumler[bi]!.adimlar[ai]!)
  delete (a as any).id // sabit kimlik kopyalanmaz (çakışma olmasın)
  kaynak.value!.bolumler[bi]!.adimlar.splice(ai + 1, 0, a)
}

// Adımın bölüm içindeki genel sıra numarası (panel numarasına yakın; pasif dahil)
function adimNo(bi: number, ai: number) {
  let n = 0
  for (let k = 0; k < bi; k++) n += kaynak.value!.bolumler[k]!.adimlar.length
  return n + ai + 1
}

// --- Sürükle-bırak (aynı bölüm içinde adımlar; bölümler) ---
const surukIzni = ref<'adim' | 'bolum' | null>(null)
function baslikMousedown(e: MouseEvent) {
  const t = e.target as HTMLElement | null
  if (!t) { surukIzni.value = null; return }
  // Form girdileri, açık adım gövdesi veya kontrol düğmeleri üzerindeyken sürüklemeyi kapat
  // (böylece input/textarea içinde metin seçimi bozulmaz ve yanlışlıkla soluk katman oluşmaz).
  if (t.closest('input, textarea, select, [contenteditable], a, .govde, .kontrol, .bolum-kontrol')) {
    surukIzni.value = null
    return
  }
  if (t.closest('.adim-sar .bas')) {
    surukIzni.value = 'adim'
  } else if (t.closest('.bolum-bas')) {
    surukIzni.value = 'bolum'
  } else {
    surukIzni.value = null
  }
}

const surukAdim = ref<{ bi: number; ai: number } | null>(null)
function adimSurukBasla(e: DragEvent, bi: number, ai: number) {
  e.stopPropagation()
  if (surukIzni.value !== 'adim') {
    e.preventDefault()
    surukAdim.value = null
    return
  }
  surukAdim.value = { bi, ai }
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function adimBirak(bi: number, ai: number) {
  const s = surukAdim.value
  surukAdim.value = null
  surukIzni.value = null
  if (!s || s.bi !== bi || s.ai === ai) return
  const arr = kaynak.value!.bolumler[bi]!.adimlar
  const x = arr.splice(s.ai, 1)[0]!
  arr.splice(ai, 0, x)
}

const surukBolum = ref<number | null>(null)
function bolumSurukBasla(e: DragEvent, bi: number) {
  if (surukIzni.value !== 'bolum') {
    e.preventDefault()
    surukBolum.value = null
    return
  }
  surukBolum.value = bi
  if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
}
function bolumBirak(bi: number) {
  const s = surukBolum.value
  surukBolum.value = null
  surukIzni.value = null
  if (s === null || s === bi) return
  const arr = kaynak.value!.bolumler
  const x = arr.splice(s, 1)[0]!
  arr.splice(bi, 0, x)
}
function surukTemizle() {
  surukAdim.value = null
  surukBolum.value = null
  surukIzni.value = null
}

// Kapalı/açık bölümler
const kapali = reactive<Record<number, boolean>>({})

onMounted(yukle)

// Kaydedilmemiş değişiklikle çıkışta uyar
onBeforeRouteLeave(() => {
  if (kirli.value && !confirm('Kaydedilmemiş değişiklikler var. Yine de çıkılsın mı?')) return false
})
function sayfadanCikis(e: BeforeUnloadEvent) {
  if (kirli.value) { e.preventDefault(); e.returnValue = '' }
}
onMounted(() => window.addEventListener('beforeunload', sayfadanCikis))
onBeforeUnmount(() => window.removeEventListener('beforeunload', sayfadanCikis))
</script>

<template>
  <div class="duzen">
    <header class="ustbar">
      <NuxtLink to="/ogretmen" class="soluk geri">← Öğretmen</NuxtLink>
      <div class="baslik-alan">
        <h1>Ders düzenle</h1>
        <span class="soluk kucuk">{{ id }} · {{ toplamAdim }} adım</span>
      </div>
      <div class="kayit">
        <span v-if="kaydHata" class="hata-metni">{{ kaydHata }}</span>
        <span v-else-if="kirli" class="soluk kucuk">kaydedilmedi</span>
        <span v-else-if="kaynak" class="soluk kucuk">✓ kayıtlı</span>
        <a :href="`/sun/${id}`" target="_blank" class="dugme dugme--kucuk dugme--hayalet">▶ Önizle</a>
        <button class="dugme dugme--ana" :disabled="!kirli || kaydediliyor" @click="kaydet">
          {{ kaydediliyor ? 'Kaydediliyor…' : 'Kaydet' }}
        </button>
      </div>
    </header>

    <p v-if="yukleniyor" class="soluk orta">Yükleniyor…</p>
    <p v-else-if="hata" class="hata-kutu orta">{{ hata }}</p>

    <template v-else-if="kaynak">
      <!-- Üst bilgi -->
      <section class="kart meta">
        <div class="meta-izgara">
          <label>Ders adı<input v-model="kaynak.ad" class="girdi"></label>
          <label>Düzen
            <select v-model="kaynak.duzen" class="girdi">
              <option v-for="d in duzenler" :key="d" :value="d">{{ duzenAd[d] }}</option>
            </select>
          </label>
        </div>
        <label>Açıklama (öğretmen sayfasında görünür)
          <input v-model="kaynak.aciklama" class="girdi"></label>
        <label class="onay"><input v-model="kaynak.puanGoster" type="checkbox"> Öğrenciler kendi puanını üst barda görsün</label>
      </section>

      <!-- Bölümler -->
      <div class="bolumler" @mousedown="baslikMousedown" @mouseup="surukTemizle">
        <section
          v-for="(bolum, bi) in kaynak.bolumler"
          :key="anahtar(bolum)"
          class="kart bolum"
          :class="{ suruk: surukBolum === bi }"
          :draggable="surukIzni === 'bolum'"
          @dragstart="bolumSurukBasla($event, bi)"
          @dragover.prevent
          @drop="bolumBirak(bi)"
          @dragend="surukTemizle"
        >
          <div class="bolum-bas">
            <button type="button" class="ac" :title="kapali[bi] ? 'Aç' : 'Kapat'" @click="kapali[bi] = !kapali[bi]">
              <span class="ok" :class="{ donuk: !kapali[bi] }">▸</span>
            </button>
            <input v-model="bolum.ad" class="girdi bolum-ad" placeholder="Bölüm adı">
            <span class="etiket">{{ bolum.adimlar.length }} adım</span>
            <div class="bolum-kontrol">
              <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Yukarı" :disabled="bi === 0" @click="tasi(kaynak.bolumler, bi, -1)">↑</button>
              <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Aşağı" :disabled="bi === kaynak.bolumler.length - 1" @click="tasi(kaynak.bolumler, bi, 1)">↓</button>
              <button type="button" class="dugme dugme--kucuk dugme--tehlike" title="Bölümü sil" @click="bolumSil(bi)">🗑</button>
            </div>
          </div>

          <div v-show="!kapali[bi]" class="adim-liste">
            <DuzenAdim
              v-for="(adim, ai) in bolum.adimlar"
              :key="anahtar(adim)"
              :adim="adim"
              :no="adimNo(bi, ai)"
              :ozel-sahneler="kaynak.ozelSahneler"
              :bolum-adlari="kaynak.bolumler.map(b => b.ad)"
              :bolum-index="bi"
              :ilk="ai === 0"
              :son="ai === bolum.adimlar.length - 1"
              class="adim-sar"
              :class="{ suruk: surukAdim && surukAdim.bi === bi && surukAdim.ai === ai }"
              :draggable="surukIzni === 'adim'"
              @dragstart="adimSurukBasla($event, bi, ai)"
              @dragover.prevent
              @drop="adimBirak(bi, ai)"
              @dragend="surukTemizle"
              @yukari="tasi(bolum.adimlar, ai, -1)"
              @asagi="tasi(bolum.adimlar, ai, 1)"
              @ekle-alt="adimEkle(bi, ai + 1)"
              @bolume-tasi="hedefBi => adimBolumeTasi(bi, ai, hedefBi)"
              @sil="adimSil(bi, ai)"
              @kopyala="adimKopyala(bi, ai)"
            />
            <button type="button" class="dugme dugme--kucuk ekle" @click="adimEkle(bi)">+ Adım ekle</button>
          </div>
        </section>

        <button type="button" class="dugme bolum-ekle" @click="bolumEkle">+ Bölüm ekle</button>
      </div>

      <p class="soluk ipucu-alt">
        Kaydedince her bölüm <code>bolumler/*.yaml</code> dosyasına, sıra <code>ders.yaml</code>'a yazılır.
        Açık bir oda varsa panelde <b>↻ Ders</b> ile güncel hali yükle.
      </p>
    </template>
  </div>
</template>

<style scoped>
.duzen {
  max-width: 60rem;
  margin: 0 auto;
  padding: 1rem 1rem 5rem;
  display: grid;
  gap: 1.25rem;
}
.ustbar {
  position: sticky;
  top: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.6rem 0;
  background: color-mix(in srgb, var(--zemin) 92%, transparent);
  backdrop-filter: blur(6px);
  border-bottom: 1px solid var(--cizgi);
}
.geri {
  text-decoration: none;
  white-space: nowrap;
}
.baslik-alan {
  flex: 1;
  min-width: 0;
}
.baslik-alan h1 {
  margin: 0;
  font-size: 1.25rem;
}
.kucuk {
  font-size: 0.8rem;
}
.kayit {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
  justify-content: flex-end;
}
.orta {
  text-align: center;
  padding: 2rem;
}
.meta {
  padding: 1rem;
  display: grid;
  gap: 0.75rem;
}
.meta-izgara {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 0.75rem;
}
.meta label,
.onay {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--soluk);
}
.onay {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--metin);
}
.onay input {
  width: auto;
  min-height: 0;
}
.bolumler {
  display: grid;
  gap: 1rem;
}
.bolum {
  padding: 0.5rem 0.75rem 0.75rem;
}
.bolum.suruk,
.adim-sar.suruk {
  opacity: 0.4;
}
.bolum-bas {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.ac {
  background: none;
  border: 0;
  padding: 0.3rem;
}
.ok {
  display: inline-block;
  transition: transform 0.15s;
  color: var(--soluk);
}
.ok.donuk {
  transform: rotate(90deg);
}
.bolum-ad {
  flex: 1;
  font-weight: 700;
  min-width: 0;
}
.bolum-kontrol {
  display: flex;
  gap: 0.25rem;
  flex: none;
}
.adim-liste {
  display: grid;
  gap: 0.5rem;
  margin-top: 0.6rem;
  padding-left: 0.25rem;
  border-left: 2px solid var(--cizgi);
  padding-left: 0.75rem;
}
.ekle {
  justify-self: start;
}
.bolum-ekle {
  justify-self: center;
  border-style: dashed;
}
.ipucu-alt {
  font-size: 0.8rem;
  text-align: center;
}
.hata-kutu {
  white-space: pre-wrap;
  padding: 1rem;
  border-radius: 8px;
  color: #ffd7d7;
  background: #2a1414;
}
@media (max-width: 540px) {
  .meta-izgara {
    grid-template-columns: 1fr;
  }
  .ustbar {
    flex-wrap: wrap;
  }
  .baslik-alan h1 {
    font-size: 1.1rem;
  }
}
</style>
