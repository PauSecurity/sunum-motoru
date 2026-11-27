<script setup lang="ts">
import { sahneYuzu, type YukluDers } from '#shared/ders'
import type { Yuz } from '#shared/protokol'

// Oda açmadan saf sunum. Etkileşimli adımlar sadece soru olarak görünür.
// Kısayollar: → Boşluk PageDown (sonraki), ← PageUp (önceki), Home/End, F (tam ekran), M (meme), Esc
const route = useRoute()
const router = useRouter()
const dersId = String(route.params.ders)

const ders = ref<YukluDers | null>(null)
const memeler = ref<string[]>([])
const hata = ref<string | null>(null)

onMounted(async () => {
  try {
    const r = await $fetch<{ ders: YukluDers; memeler: string[] }>(`/api/dersler/${dersId}`)
    ders.value = r.ders
    memeler.value = r.memeler
  } catch (e: any) {
    hata.value = e?.statusCode === 401 ? 'Öğretmen girişi gerekli' : (e?.data?.message ?? 'Ders yüklenemedi')
  }
})

useHead(() => ({ title: ders.value?.ad ?? 'Sunum' }))

// Sıra adres çubuğunda (?s=3): yenileyince yerinde kalır
const sira = computed(() => {
  const s = Number(route.query.s)
  const n = ders.value?.adimlar.length ?? 1
  return Number.isInteger(s) && s >= 1 && s <= n ? s - 1 : 0
})
const adim = computed(() => ders.value?.adimlar[sira.value])
const yuz = computed<Yuz | null>(() => (adim.value ? { id: `a${sira.value}`, sahne: sahneYuzu(adim.value), etkinlikId: null } : null))

function git(i: number) {
  if (!ders.value) return
  const hedef = Math.min(Math.max(i, 0), ders.value.adimlar.length - 1)
  if (hedef !== sira.value) router.replace({ query: { s: hedef + 1 } })
}

// Meme: rastgele, aynısı üst üste gelmez
const meme = ref<{ id: number; dosya: string } | null>(null)
let memeSayac = 0
let sonMeme = ''
function memeDegistir() {
  if (meme.value) return (meme.value = null)
  const adaylar = memeler.value.length > 1 ? memeler.value.filter(m => m !== sonMeme) : memeler.value
  if (!adaylar.length) return
  sonMeme = adaylar[Math.floor(Math.random() * adaylar.length)]!
  meme.value = { id: ++memeSayac, dosya: sonMeme }
}

function tamEkran() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => {})
}

function tus(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  const t = e.key.toLowerCase()
  if (t === 'm') return !e.repeat && memeDegistir()
  if (meme.value) {
    if (t === 'escape') meme.value = null
    return
  }
  switch (t) {
    case 'arrowright':
    case 'pagedown':
    case ' ':
      e.preventDefault()
      git(sira.value + 1)
      break
    case 'arrowleft':
    case 'pageup':
      e.preventDefault()
      git(sira.value - 1)
      break
    case 'home':
      git(0)
      break
    case 'end':
      git(Infinity)
      break
    case 'f':
      tamEkran()
      break
  }
}

onMounted(() => window.addEventListener('keydown', tus))
onBeforeUnmount(() => window.removeEventListener('keydown', tus))
</script>

<template>
  <div class="sunum">
    <div v-if="hata" class="ortala">
      <h2>{{ hata }}</h2>
      <NuxtLink to="/ogretmen" class="dugme">Öğretmen sayfası</NuxtLink>
    </div>
    <template v-else-if="ders && yuz">
      <div class="sahne-alan">
        <SahneGoster :yuz="yuz" :bolumler="ders.bolumler" rol="sahne" tiklanabilir @git="git" />
      </div>
      <footer class="sunum-alt">
        <span>{{ adim?.bolumAd }}</span>
        <span class="sayac mono">
          <button aria-label="Önceki" @click="git(sira - 1)">‹</button>
          {{ sira + 1 }} / {{ ders.adimlar.length }}
          <button aria-label="Sonraki" @click="git(sira + 1)">›</button>
        </span>
      </footer>
      <div class="ilerleme" :style="{ width: `${((sira + 1) / ders.adimlar.length) * 100}%` }" />
      <MemeKatmani :meme="meme" @kapat="meme = null" />
    </template>
  </div>
</template>

<style scoped>
.sunum {
  position: fixed;
  inset: 0;
  overflow: hidden;
  user-select: none;
}

.sahne-alan {
  position: absolute;
  inset: 0 0 3.5rem;
}

.ortala {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.sunum-alt {
  position: absolute;
  inset: auto 0 0;
  height: 3.5rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 1.5rem;
  color: var(--soluk);
  font-size: 0.95rem;
}

.sayac {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.sayac button {
  width: 2rem;
  height: 2rem;
  background: none;
  border: 1px solid var(--cizgi);
  border-radius: 6px;
  color: var(--soluk);
}

.ilerleme {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  background: var(--vurgu);
  transition: width 0.3s;
}
</style>
