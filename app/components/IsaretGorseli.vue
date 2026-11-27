<script setup lang="ts">
import type { Bolge } from '#shared/ders'

// Görsel üzerinde yüzde koordinatlı işaretler. SVG oranı koruyarak kutuya sığar.
const props = defineProps<{
  src: string
  noktalar?: { x: number; y: number; tur?: 'benim' | 'iyi' | 'kotu' | 'diger' }[]
  bolgeler?: Bolge[] | null
  tiklanabilir?: boolean
  doldur?: boolean
}>()
const emit = defineEmits<{ tik: [nokta: { x: number; y: number }] }>()

const boyut = ref({ g: 100, y: 100 })
const svg = ref<SVGSVGElement | null>(null)

watch(
  () => props.src,
  src => {
    const img = new Image()
    img.onload = () => (boyut.value = { g: img.naturalWidth || 100, y: img.naturalHeight || 100 })
    img.src = src
  },
  { immediate: true },
)

const r = computed(() => Math.max(boyut.value.g, boyut.value.y) * 0.014)

function tikla(e: MouseEvent) {
  if (!props.tiklanabilir || !svg.value) return
  const m = svg.value.getScreenCTM()
  if (!m) return
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse())
  const x = (p.x / boyut.value.g) * 100
  const y = (p.y / boyut.value.y) * 100
  if (x < 0 || x > 100 || y < 0 || y > 100) return
  emit('tik', { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 })
}
</script>

<template>
  <svg
    ref="svg"
    class="isaret"
    :class="{ doldur, tiklanabilir }"
    :viewBox="`0 0 ${boyut.g} ${boyut.y}`"
    preserveAspectRatio="xMidYMid meet"
    @click="tikla"
  >
    <image :href="src" x="0" y="0" :width="boyut.g" :height="boyut.y" />
    <g v-if="bolgeler">
      <rect
        v-for="(b, i) in bolgeler"
        :key="`b${i}`"
        class="bolge"
        :x="(b.x / 100) * boyut.g"
        :y="(b.y / 100) * boyut.y"
        :width="(b.gen / 100) * boyut.g"
        :height="(b.yuk / 100) * boyut.y"
        :rx="r * 0.5"
      />
    </g>
    <circle
      v-for="(n, i) in noktalar ?? []"
      :key="i"
      :class="`nokta-${n.tur ?? 'diger'}`"
      :cx="(n.x / 100) * boyut.g"
      :cy="(n.y / 100) * boyut.y"
      :r="n.tur === 'diger' ? r * 0.7 : r"
    />
  </svg>
</template>

<style scoped>
.isaret {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 8px;
  user-select: none;
}

.isaret.doldur {
  height: 100%;
}

.tiklanabilir {
  cursor: crosshair;
  touch-action: manipulation;
}

.bolge {
  fill: color-mix(in srgb, var(--basari) 18%, transparent);
  stroke: var(--basari);
  stroke-width: 0.4%;
}

circle {
  stroke: #000;
  stroke-width: 0.15%;
}

.nokta-benim {
  fill: var(--vurgu);
}

.nokta-iyi {
  fill: var(--basari);
}

.nokta-kotu {
  fill: var(--hata);
}

.nokta-diger {
  fill: color-mix(in srgb, var(--secenek-2) 70%, transparent);
  stroke: none;
}
</style>
