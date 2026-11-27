<script setup lang="ts">
import { marked } from 'marked'
import { maddeNesnesi, type Sahne } from '#shared/ders'
import type { SiraSatiri } from '#shared/protokol'

// Etkileşimsiz sunum türleri. Ölçüler kutuya (cqw/cqh) göre olduğundan projeksiyonda,
// telefonda ve panel önizlemesinde aynı görünür. İçerik sığmazsa --olcek ile otomatik küçülür.
const props = defineProps<{
  sahne: Sahne
  bolumler?: { ad: string; ilkAdim: number }[]
  siralama?: SiraSatiri[] | null
  // Bölüm kartları tıklanınca o bölüme gidilebilir mi (öğretmen/sahne)
  tiklanabilir?: boolean
  // Video gibi sesli içerik kendiliğinden oynasın mı (önizlemede kapalı)
  oynat?: boolean
}>()
const emit = defineEmits<{ git: [no: number] }>()

const html = computed(() =>
  props.sahne.tur === 'metin' ? (marked.parse(props.sahne.metin, { async: false }) as string) : '',
)
// İçerik ders dosyasından (öğretmenden) gelir; öğrenci girdisi buraya hiç ulaşmaz.

// Satır içi **kalın** ve `kod` biçimlendirmesi (liste, akış ve kart metinleri için)
function satirIci(metin?: string): string {
  if (!metin) return ''
  const temiz = metin
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
  return temiz
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>')
}

// --- Liste: düz ya da açılır (tıklanınca altında açıklama) ---
const maddeler = computed(() =>
  props.sahne.tur === 'liste' ? props.sahne.maddeler.map(maddeNesnesi) : [],
)
// En az bir maddenin açıklaması varsa liste "açılır" (akordeon) olur.
const acilirListe = computed(() => maddeler.value.some(m => m.metin))
const acik = reactive(new Set<number>())
function acForward(i: number) {
  if (acik.has(i)) acik.delete(i)
  else acik.add(i)
  sigdir()
}

// --- Otomatik sığdırma: projeksiyonda kaydırma çubuğu çıkmasını engeller ---
const slaytEl = ref<HTMLElement | null>(null)
const olcek = ref(1)
let sigdirSira = 0

async function sigdir() {
  const sira = ++sigdirSira
  olcek.value = 1
  await nextTick()
  if (sira !== sigdirSira) return
  const el = slaytEl.value
  if (!el || props.sahne.tur === 'iframe' || props.sahne.tur === 'gorsel' || props.sahne.tur === 'video') return
  const yuk = el.clientHeight
  if (yuk <= 0) return
  const tasma = el.scrollHeight / yuk
  if (tasma > 1.01) {
    olcek.value = Number(Math.max(0.42, Math.min(1, 0.96 / Math.pow(tasma, 0.62))).toFixed(3))
    await nextTick()
    let adim = 0
    while (sira === sigdirSira && el.scrollHeight > el.clientHeight + 2 && olcek.value > 0.4 && adim < 8) {
      olcek.value = Number(Math.max(0.4, olcek.value * 0.92).toFixed(3))
      await nextTick()
      adim++
    }
  }
}

// Slayt değişince açık maddeleri sıfırla ve boyutu yeniden sığdır
watch(
  () => props.sahne,
  () => {
    acik.clear()
    sigdir()
  },
  { deep: true },
)

let gozlemci: ResizeObserver | null = null
let sonBoyut = ''
onMounted(() => {
  sigdir()
  if (typeof ResizeObserver !== 'undefined') {
    gozlemci = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect
      if (!r) return
      const anahtar = `${Math.round(r.width)}x${Math.round(r.height)}`
      if (anahtar !== sonBoyut) {
        sonBoyut = anahtar
        sigdir()
      }
    })
    if (slaytEl.value) gozlemci.observe(slaytEl.value)
  }
})
watch(slaytEl, (yeni, eski) => {
  if (eski && gozlemci) gozlemci.unobserve(eski)
  if (yeni && gozlemci) gozlemci.observe(yeni)
})
onBeforeUnmount(() => {
  gozlemci?.disconnect()
})
</script>

<template>
  <section
    v-if="sahne.tur === 'kapak' || sahne.tur === 'baslik'"
    ref="slaytEl"
    class="slayt slayt--olcekli"
    :class="{ 'slayt--kapak slayt--orta': sahne.tur === 'kapak' }"
    :style="{ '--olcek': olcek }"
  >
    <h1>{{ sahne.baslik }}</h1>
    <p v-if="sahne.alt" class="alt">{{ sahne.alt }}</p>
  </section>

  <section
    v-else-if="sahne.tur === 'soru-metni'"
    ref="slaytEl"
    class="slayt slayt--orta slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <h1 class="cok-satir">{{ sahne.metin }}</h1>
  </section>

  <section
    v-else-if="sahne.tur === 'liste'"
    ref="slaytEl"
    class="slayt slayt--liste slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <div class="slayt-ust-baslik">
      <span class="slayt-rozet slayt-rozet--kavram">📘 KAVRAMLAR &amp; TERİMLER</span>
      <h2>{{ sahne.baslik }}</h2>
    </div>
    <ul v-if="acilirListe" class="acilir-liste" :class="{ 'iki-sutun': maddeler.length > 4 }">
      <li v-for="(m, i) in maddeler" :key="i" :class="{ acik: acik.has(i), bos: !m.metin }">
        <component
          :is="m.metin ? 'button' : 'div'"
          :type="m.metin ? 'button' : undefined"
          class="acilir-bas"
          :class="{ tiklanir: m.metin }"
          @click="m.metin && acForward(i)"
        >
          <span class="acilir-no">{{ String(i + 1).padStart(2, '0') }}</span>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <span class="acilir-baslik" v-html="satirIci(m.baslik)" />
          <span v-if="m.metin" class="acilir-ok" aria-hidden="true">▾</span>
        </component>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div v-if="m.metin && acik.has(i)" class="acilir-detay" v-html="satirIci(m.metin)" />
      </li>
    </ul>
    <ul v-else class="maddeler">
      <!-- eslint-disable-next-line vue/no-v-html -->
      <li v-for="(m, i) in maddeler" :key="i" v-html="satirIci(m.baslik)" />
    </ul>
  </section>

  <section
    v-else-if="sahne.tur === 'akis'"
    ref="slaytEl"
    class="slayt slayt--akis slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <div class="slayt-ust-baslik">
      <span class="slayt-rozet slayt-rozet--akis">🧭 SENARYO &amp; ÇALIŞMA AKIŞI</span>
      <h2>{{ sahne.baslik }}</h2>
      <p v-if="sahne.alt" class="akis-alt">{{ sahne.alt }}</p>
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="sahne.ozet" class="akis-ozet" v-html="satirIci(sahne.ozet)" />

    <ol class="akis-izgara" :class="`akis-izgara--${Math.min(sahne.adimlar.length, 4)}`">
      <li
        v-for="(a, i) in sahne.adimlar"
        :key="i"
        class="akis-kart"
        :class="`akis-kart--${a.vurgu ?? 'normal'}`"
      >
        <div class="akis-kart-ust">
          <span class="akis-adim-no">{{ i + 1 }}</span>
          <span v-if="a.etiket" class="akis-etiket">{{ a.etiket }}</span>
          <span v-if="i < sahne.adimlar.length - 1" class="akis-ok-bag" aria-hidden="true">→</span>
        </div>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <h3 class="akis-kart-baslik" v-html="satirIci(a.baslik)" />
        <!-- eslint-disable-next-line vue/no-v-html -->
        <p v-if="a.metin" class="akis-kart-metin" v-html="satirIci(a.metin)" />
      </li>
    </ol>

    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="sahne.altNot" class="slayt-alt-not" v-html="satirIci(sahne.altNot)" />
  </section>

  <section
    v-else-if="sahne.tur === 'kartlar'"
    ref="slaytEl"
    class="slayt slayt--kartlar slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <div class="slayt-ust-baslik">
      <span class="slayt-rozet slayt-rozet--kartlar">⚡ TEKNİK ANALİZ &amp; VAKA</span>
      <h2>{{ sahne.baslik }}</h2>
      <p v-if="sahne.alt" class="akis-alt">{{ sahne.alt }}</p>
    </div>

    <div class="bento-izgara" :class="`bento-izgara--${Math.min(sahne.kartlar.length, 4)}`">
      <article
        v-for="(k, i) in sahne.kartlar"
        :key="i"
        class="bento-kart"
        :class="`bento-kart--${k.renk ?? 'bilgi'}`"
      >
        <header class="bento-ust">
          <span v-if="k.etiket" class="bento-etiket">{{ k.etiket }}</span>
          <!-- eslint-disable-next-line vue/no-v-html -->
          <h3 class="bento-baslik" v-html="satirIci(k.baslik)" />
        </header>
        <!-- eslint-disable-next-line vue/no-v-html -->
        <div class="bento-metin" v-html="satirIci(k.metin)" />
        <pre v-if="k.kod" class="bento-kod"><code>{{ k.kod }}</code></pre>
      </article>
    </div>

    <!-- eslint-disable-next-line vue/no-v-html -->
    <div v-if="sahne.altNot" class="slayt-alt-not" v-html="satirIci(sahne.altNot)" />
  </section>

  <section
    v-else-if="sahne.tur === 'bolum'"
    ref="slaytEl"
    class="slayt slayt--orta slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <p v-if="sahne.sira" class="bolum-no">{{ String(sahne.sira).padStart(2, '0') }}</p>
    <h1>{{ sahne.baslik }}</h1>
  </section>

  <section
    v-else-if="sahne.tur === 'bolumler'"
    ref="slaytEl"
    class="slayt slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <h2 v-if="sahne.baslik">{{ sahne.baslik }}</h2>
    <div class="alan-izgara">
      <component
        :is="tiklanabilir ? 'button' : 'div'"
        v-for="(b, i) in (bolumler ?? []).slice(1)"
        :key="b.ilkAdim"
        class="alan-kart"
        @click="tiklanabilir && emit('git', b.ilkAdim)"
      >
        <span class="alan-no">{{ String(i + 1).padStart(2, '0') }}</span>
        {{ b.ad }}
      </component>
    </div>
  </section>

  <section
    v-else-if="sahne.tur === 'metin'"
    ref="slaytEl"
    class="slayt metin-slayt slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <h2 v-if="sahne.baslik">{{ sahne.baslik }}</h2>
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="md" v-html="html" />
  </section>

  <section v-else-if="sahne.tur === 'gorsel'" class="slayt medya-slayt">
    <h2 v-if="sahne.baslik">{{ sahne.baslik }}</h2>
    <img :src="sahne.src" alt="">
  </section>

  <section v-else-if="sahne.tur === 'video'" class="slayt medya-slayt">
    <h2 v-if="sahne.baslik">{{ sahne.baslik }}</h2>
    <video
      :src="sahne.src"
      :autoplay="oynat && sahne.otomatik"
      :muted="sahne.sessiz || !oynat"
      :loop="sahne.dongu"
      controls
      playsinline
      preload="metadata"
    />
  </section>

  <section v-else-if="sahne.tur === 'iframe'" class="slayt iframe-slayt">
    <iframe :src="sahne.src" allow="fullscreen; autoplay; clipboard-write" referrerpolicy="no-referrer" />
  </section>

  <section
    v-else-if="sahne.tur === 'siralama'"
    ref="slaytEl"
    class="slayt slayt--olcekli"
    :style="{ '--olcek': olcek }"
  >
    <h2>{{ sahne.baslik ?? 'Sıralama' }}</h2>
    <ol v-if="siralama?.length" class="sira-listesi">
      <li v-for="(s, i) in siralama" :key="i" :class="{ ilk: i < 3 }">
        <span class="sira-no">{{ i + 1 }}</span>
        <span class="sira-ad">{{ s.ad }}</span>
        <span class="sira-puan">{{ s.puan }}</span>
      </li>
    </ol>
    <p v-else class="alt">Henüz puan yok.</p>
  </section>

  <section v-else-if="sahne.tur === 'ekrana-bak'" class="slayt slayt--orta">
    <p class="ekrana-bak-ikon" aria-hidden="true">👀</p>
    <h2>{{ sahne.metin ?? 'Ekrana bak' }}</h2>
  </section>
</template>

<style scoped>
/* --- Otomatik sığdırma: --olcek küçüldükçe font, boşluk ve kenar payı orantılı küçülür --- */
.slayt--olcekli {
  padding: calc(5.5cqh * var(--olcek, 1)) calc(6.5cqw * var(--olcek, 1));
  gap: calc(2.1cqh * var(--olcek, 1));
  overflow: hidden;
}

.slayt--olcekli h1 {
  font-size: calc(min(7.6cqw, 13.5cqh) * var(--olcek, 1));
}

.slayt--olcekli.slayt--kapak h1 {
  font-size: calc(min(9.5cqw, 16cqh) * var(--olcek, 1));
}

.slayt--olcekli h2 {
  font-size: calc(min(4.4cqw, 8.2cqh) * var(--olcek, 1));
}

.slayt--olcekli .alt {
  font-size: calc(min(2.8cqw, 5.5cqh) * var(--olcek, 1));
}

/* Üst kategori rozeti + başlık bloğu */
.slayt-ust-baslik {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(0.9cqh * var(--olcek, 1));
}

.slayt-rozet {
  display: inline-flex;
  align-items: center;
  gap: 0.6cqmin;
  padding: calc(0.45cqmin * var(--olcek, 1)) calc(1.3cqmin * var(--olcek, 1));
  border-radius: 999px;
  font-family: var(--mono);
  font-size: calc(min(1.35cqw, 2.5cqh) * var(--olcek, 1));
  font-weight: 700;
  letter-spacing: 0.06em;
  border: 1px solid var(--cizgi);
}

.slayt-rozet--kavram {
  color: var(--vurgu);
  background: color-mix(in srgb, var(--vurgu) 13%, var(--yuzey));
  border-color: color-mix(in srgb, var(--vurgu) 42%, var(--cizgi));
}

.slayt-rozet--akis {
  color: #a5b4fc;
  background: rgba(129, 140, 248, 0.14);
  border-color: rgba(129, 140, 248, 0.42);
}

.slayt-rozet--kartlar {
  color: #fbbf24;
  background: rgba(251, 191, 36, 0.13);
  border-color: rgba(251, 191, 36, 0.42);
}

.akis-alt {
  margin: 0;
  font-size: calc(min(2.1cqw, 3.8cqh) * var(--olcek, 1));
  color: var(--soluk);
  font-weight: 500;
}

.medya-slayt {
  align-items: center;
  gap: 3cqh;
}

.medya-slayt h2 {
  margin: 0;
}

.medya-slayt img,
.medya-slayt video {
  min-width: 0;
  min-height: 0;
  width: 100%;
  height: 100%;
  max-width: 100%;
  max-height: 100%;
  flex: 1;
  object-fit: contain;
  border-radius: var(--yaricap);
}

.iframe-slayt {
  padding: 0;
}

.iframe-slayt iframe {
  width: 100%;
  height: 100%;
  border: 0;
  background: #fff;
}

.metin-slayt {
  justify-content: flex-start;
  overflow: hidden;
}

.md {
  font-size: calc(min(2.35cqw, 4.4cqh) * var(--olcek, 1));
  line-height: 1.48;
}

.md :deep(p),
.md :deep(ul),
.md :deep(ol),
.md :deep(blockquote) {
  margin: calc(1.1cqh * var(--olcek, 1)) 0;
}

.md :deep(pre) {
  margin: calc(1.2cqh * var(--olcek, 1)) 0;
  padding: calc(1.4cqmin * var(--olcek, 1)) calc(1.8cqmin * var(--olcek, 1));
  background: #090d12;
  border: 1px solid var(--cizgi);
  border-left: 0.5cqmin solid var(--vurgu);
  border-radius: 8px;
  overflow-x: auto;
  font-size: 0.82em;
  line-height: 1.4;
}

.md :deep(code) {
  font-family: var(--mono);
}

.md :deep(img) {
  max-width: 100%;
  border-radius: 8px;
}

.md :deep(h1),
.md :deep(h2),
.md :deep(h3) {
  margin: calc(1.4cqh * var(--olcek, 1)) 0 calc(0.6cqh * var(--olcek, 1));
  line-height: 1.15;
}

.sira-listesi {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: calc(1.2cqmin * var(--olcek, 1));
  font-size: calc(min(2.8cqw, 5.2cqh) * var(--olcek, 1));
}

.sira-listesi li {
  display: grid;
  grid-template-columns: 2.4em 1fr auto;
  align-items: center;
  gap: 1.5cqmin;
  padding: calc(1.2cqmin * var(--olcek, 1)) calc(2cqmin * var(--olcek, 1));
  background: var(--yuzey);
  border-radius: 8px;
}

.sira-listesi li.ilk {
  border: 1px solid var(--vurgu);
}

.sira-no,
.sira-puan {
  font-family: var(--mono);
  color: var(--vurgu);
}

.sira-ad {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ekrana-bak-ikon {
  margin: 0 0 2cqh;
  font-size: min(12cqw, 22cqh);
}

/* --- 1) KAVRAM / TERİM LİSTESİ (tur: liste) --- */
.slayt--liste {
  justify-content: flex-start;
}

.acilir-liste {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-auto-rows: max-content;
  gap: calc(1.35cqmin * var(--olcek, 1));
  align-content: start;
  align-items: start;
  overflow: visible;
  font-size: calc(min(2.3cqw, 4.1cqh) * var(--olcek, 1));
}

.acilir-liste.iki-sutun {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.acilir-liste li {
  border: 1px solid var(--cizgi);
  border-left: 0.6cqmin solid var(--vurgu);
  border-radius: 1.6cqmin;
  background: linear-gradient(135deg, color-mix(in srgb, var(--vurgu) 7%, var(--yuzey)) 0%, var(--yuzey) 70%);
  transition: border-color 0.15s, background 0.15s;
}

.acilir-liste li.acik {
  border-color: color-mix(in srgb, var(--vurgu) 55%, var(--cizgi));
  border-left-color: var(--vurgu);
  background: linear-gradient(135deg, color-mix(in srgb, var(--vurgu) 14%, var(--yuzey)) 0%, var(--yuzey) 78%);
}

.acilir-bas {
  width: 100%;
  display: flex;
  align-items: center;
  gap: calc(1.4cqmin * var(--olcek, 1));
  padding: calc(1.55cqmin * var(--olcek, 1)) calc(2cqmin * var(--olcek, 1));
  margin: 0;
  background: none;
  border: 0;
  border-radius: inherit;
  color: inherit;
  font: inherit;
  font-weight: 650;
  text-align: left;
}

.acilir-bas.tiklanir {
  cursor: pointer;
}

.acilir-bas.tiklanir:hover {
  background: color-mix(in srgb, var(--vurgu) 8%, transparent);
}

.acilir-no {
  flex: none;
  font-family: var(--mono);
  font-size: 0.78em;
  font-weight: 700;
  color: var(--vurgu);
  opacity: 0.85;
}

.acilir-baslik {
  flex: 1;
  min-width: 0;
  line-height: 1.25;
}

.acilir-ok {
  flex: none;
  color: var(--vurgu);
  font-size: 0.85em;
  transition: transform 0.18s;
}

li.acik .acilir-ok {
  transform: rotate(180deg);
}

.acilir-detay {
  padding: 0 calc(2cqmin * var(--olcek, 1)) calc(1.6cqmin * var(--olcek, 1));
  margin-left: calc(2cqmin * var(--olcek, 1) + 1.4em);
  font-size: 0.84em;
  line-height: 1.45;
  color: var(--metin);
  opacity: 0.94;
}

/* --- 2) ANLATIM / SENARYO AKIŞI (tur: akis) --- */
.slayt--akis {
  justify-content: flex-start;
  background:
    radial-gradient(125% 90% at 10% -10%, rgba(129, 140, 248, 0.16) 0%, transparent 45%),
    radial-gradient(110% 95% at 95% 110%, rgba(61, 214, 198, 0.12) 0%, transparent 45%),
    linear-gradient(170deg, #101726 0%, #0a0f17 75%);
}

.slayt--akis h2 {
  border-left-color: #818cf8;
}

.akis-ozet {
  padding: calc(1.5cqmin * var(--olcek, 1)) calc(2.2cqmin * var(--olcek, 1));
  background: linear-gradient(90deg, rgba(129, 140, 248, 0.14), rgba(21, 28, 37, 0.92));
  border: 1px solid rgba(129, 140, 248, 0.35);
  border-left: 0.6cqmin solid #818cf8;
  border-radius: 1.5cqmin;
  font-size: calc(min(2.15cqw, 3.85cqh) * var(--olcek, 1));
  line-height: 1.42;
  color: #eef2ff;
}

.akis-izgara {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: calc(1.5cqmin * var(--olcek, 1));
  align-items: stretch;
}

.akis-izgara--1 {
  grid-template-columns: 1fr;
}

.akis-izgara--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.akis-izgara--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.akis-izgara--4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.akis-kart {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: calc(0.9cqmin * var(--olcek, 1));
  padding: calc(1.8cqmin * var(--olcek, 1)) calc(2.1cqmin * var(--olcek, 1));
  border-radius: 1.7cqmin;
  background: linear-gradient(155deg, rgba(30, 41, 59, 0.88) 0%, rgba(17, 24, 39, 0.94) 100%);
  border: 1px solid rgba(129, 140, 248, 0.3);
  border-top: 0.55cqmin solid #818cf8;
}

.akis-kart--saldiri {
  border-color: rgba(255, 107, 107, 0.38);
  border-top-color: var(--hata);
  background: linear-gradient(155deg, rgba(58, 24, 30, 0.72) 0%, rgba(19, 24, 34, 0.95) 100%);
}

.akis-kart--savunma {
  border-color: rgba(74, 222, 128, 0.38);
  border-top-color: var(--basari);
  background: linear-gradient(155deg, rgba(20, 52, 38, 0.72) 0%, rgba(19, 24, 34, 0.95) 100%);
}

.akis-kart--uyari {
  border-color: rgba(251, 191, 36, 0.4);
  border-top-color: var(--uyari);
  background: linear-gradient(155deg, rgba(58, 44, 18, 0.72) 0%, rgba(19, 24, 34, 0.95) 100%);
}

.akis-kart-ust {
  display: flex;
  align-items: center;
  gap: 0.9cqmin;
}

.akis-adim-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: calc(2.6cqmin * var(--olcek, 1));
  height: calc(2.6cqmin * var(--olcek, 1));
  border-radius: 50%;
  background: rgba(129, 140, 248, 0.22);
  border: 1px solid rgba(129, 140, 248, 0.55);
  color: #c7d2fe;
  font-family: var(--mono);
  font-size: calc(min(1.4cqw, 2.6cqh) * var(--olcek, 1));
  font-weight: 800;
  flex: none;
}

.akis-kart--saldiri .akis-adim-no {
  background: rgba(255, 107, 107, 0.2);
  border-color: var(--hata);
  color: #fecaca;
}

.akis-kart--savunma .akis-adim-no {
  background: rgba(74, 222, 128, 0.2);
  border-color: var(--basari);
  color: #bbf7d0;
}

.akis-kart--uyari .akis-adim-no {
  background: rgba(251, 191, 36, 0.2);
  border-color: var(--uyari);
  color: #fde68a;
}

.akis-etiket {
  font-family: var(--mono);
  font-size: calc(min(1.3cqw, 2.4cqh) * var(--olcek, 1));
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--soluk);
}

.akis-ok-bag {
  margin-left: auto;
  font-family: var(--mono);
  font-size: calc(min(2cqw, 3.6cqh) * var(--olcek, 1));
  color: rgba(129, 140, 248, 0.65);
  font-weight: 700;
}

.akis-kart-baslik {
  margin: 0;
  font-size: calc(min(2.25cqw, 4.1cqh) * var(--olcek, 1));
  line-height: 1.22;
  font-weight: 750;
  color: #fff;
}

.akis-kart-metin {
  margin: 0;
  font-size: calc(min(1.9cqw, 3.45cqh) * var(--olcek, 1));
  line-height: 1.44;
  color: #d5deea;
}

/* --- 3) SALDIRI / SAVUNMA / VAKA KARTLARI (tur: kartlar) --- */
.slayt--kartlar {
  justify-content: flex-start;
}

.bento-izgara {
  display: grid;
  gap: calc(1.6cqmin * var(--olcek, 1));
  align-items: stretch;
}

.bento-izgara--1 {
  grid-template-columns: 1fr;
}

.bento-izgara--2 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.bento-izgara--3 {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.bento-izgara--4 {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.bento-kart {
  display: flex;
  flex-direction: column;
  gap: calc(1cqmin * var(--olcek, 1));
  padding: calc(1.9cqmin * var(--olcek, 1)) calc(2.2cqmin * var(--olcek, 1));
  border-radius: 1.8cqmin;
  border: 1px solid var(--cizgi);
  border-left: 0.65cqmin solid var(--vurgu);
  background: linear-gradient(145deg, rgba(28, 37, 49, 0.92) 0%, rgba(18, 24, 33, 0.96) 100%);
}

.bento-kart--saldiri {
  border-color: rgba(255, 107, 107, 0.36);
  border-left-color: #ff6b6b;
  background: linear-gradient(145deg, rgba(56, 20, 26, 0.72) 0%, rgba(18, 24, 33, 0.96) 85%);
}

.bento-kart--savunma {
  border-color: rgba(74, 222, 128, 0.36);
  border-left-color: #4ade80;
  background: linear-gradient(145deg, rgba(16, 50, 34, 0.72) 0%, rgba(18, 24, 33, 0.96) 85%);
}

.bento-kart--vaka {
  border-color: rgba(168, 85, 247, 0.38);
  border-left-color: #c084fc;
  background: linear-gradient(145deg, rgba(46, 22, 62, 0.72) 0%, rgba(18, 24, 33, 0.96) 85%);
}

.bento-kart--kural {
  border-color: rgba(251, 191, 36, 0.42);
  border-left-color: #fbbf24;
  background: linear-gradient(145deg, rgba(58, 42, 14, 0.75) 0%, rgba(18, 24, 33, 0.96) 85%);
}

.bento-ust {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: calc(0.55cqmin * var(--olcek, 1));
}

.bento-etiket {
  display: inline-flex;
  align-items: center;
  padding: 0.25cqmin 0.95cqmin;
  border-radius: 6px;
  font-family: var(--mono);
  font-size: calc(min(1.25cqw, 2.3cqh) * var(--olcek, 1));
  font-weight: 800;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  background: rgba(61, 214, 198, 0.16);
  color: var(--vurgu);
}

.bento-kart--saldiri .bento-etiket {
  background: rgba(255, 107, 107, 0.2);
  color: #fca5a5;
}

.bento-kart--savunma .bento-etiket {
  background: rgba(74, 222, 128, 0.2);
  color: #86efac;
}

.bento-kart--vaka .bento-etiket {
  background: rgba(192, 132, 252, 0.2);
  color: #d8b4fe;
}

.bento-kart--kural .bento-etiket {
  background: rgba(251, 191, 36, 0.22);
  color: #fde047;
}

.bento-baslik {
  margin: 0;
  font-size: calc(min(2.3cqw, 4.2cqh) * var(--olcek, 1));
  line-height: 1.2;
  font-weight: 760;
  color: #fff;
}

.bento-metin {
  font-size: calc(min(1.92cqw, 3.5cqh) * var(--olcek, 1));
  line-height: 1.45;
  color: #dce5f0;
}

.bento-kod {
  margin: calc(0.4cqmin * var(--olcek, 1)) 0 0;
  padding: calc(1.1cqmin * var(--olcek, 1)) calc(1.4cqmin * var(--olcek, 1));
  background: #080c11;
  border: 1px solid rgba(139, 152, 168, 0.28);
  border-radius: 8px;
  font-family: var(--mono);
  font-size: calc(min(1.55cqw, 2.85cqh) * var(--olcek, 1));
  line-height: 1.38;
  color: #7ee787;
  white-space: pre-wrap;
  word-break: break-word;
}

.slayt-alt-not {
  padding: calc(1.3cqmin * var(--olcek, 1)) calc(2cqmin * var(--olcek, 1));
  border-radius: 1.4cqmin;
  background: linear-gradient(90deg, rgba(251, 191, 36, 0.15), rgba(21, 28, 37, 0.92));
  border: 1px solid rgba(251, 191, 36, 0.42);
  border-left: 0.6cqmin solid #fbbf24;
  font-size: calc(min(1.95cqw, 3.55cqh) * var(--olcek, 1));
  line-height: 1.4;
  color: #fef3c7;
}

@container (max-aspect-ratio: 1 / 1) {
  .acilir-liste,
  .acilir-liste.iki-sutun,
  .akis-izgara,
  .bento-izgara {
    grid-template-columns: minmax(0, 1fr);
    font-size: calc(min(4.6cqw, 3.6cqh) * var(--olcek, 1));
    gap: calc(1.8cqmin * var(--olcek, 1));
  }

  .akis-ok-bag {
    display: none;
  }
}
</style>
