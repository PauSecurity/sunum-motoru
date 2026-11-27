<script setup lang="ts">
import type { OdaBilgisi, OgrenciDurumu, OgrenciEtkinlik, OzelDurum, SiraSatiri, Yuz } from '#shared/protokol'

// Öğrenci telefonunun küçültülmüş, dokunulamaz önizlemesi (panelde "öğrenciler ne görüyor").
const props = defineProps<{
  yuz: Yuz | null
  oda: OdaBilgisi
  etkinlik?: OgrenciEtkinlik | null
  ozel?: OzelDurum | null
  siralama?: SiraSatiri[] | null
  kilit?: boolean
}>()

const GEN = 375
const YUK = 700
const kutu = ref<HTMLElement | null>(null)
const olcek = ref(0.3)
let gozlemci: ResizeObserver | undefined

onMounted(() => {
  gozlemci = new ResizeObserver(([g]) => (olcek.value = (g?.contentRect.width ?? 100) / GEN))
  if (kutu.value) gozlemci.observe(kutu.value)
})
onBeforeUnmount(() => gozlemci?.disconnect())

const sahteDurum = computed<OgrenciDurumu>(() => ({
  rol: 'ogrenci',
  oda: props.oda,
  ben: { id: 'onizleme', ad: 'Önizleme', grup: null, puan: null, sira: null },
  kilit: !!props.kilit,
  yuz: props.yuz,
  etkinlik: props.etkinlik ?? null,
  ozel: props.ozel ?? null,
  meme: null,
  siralama: props.siralama ?? null,
}))
</script>

<template>
  <div ref="kutu" class="cihaz" :style="{ height: `${YUK * olcek}px` }">
    <div class="ekran" :style="{ width: `${GEN}px`, height: `${YUK}px`, transform: `scale(${olcek})` }" inert>
      <div v-if="kilit || !yuz" class="bos">
        <p class="ikon">👀</p>
        <p>Ekrana bak</p>
      </div>
      <OgrenciGoster v-else :key="yuz.id" :yuz="yuz" :durum="sahteDurum" onizleme />
    </div>
  </div>
</template>

<style scoped>
.cihaz {
  position: relative;
  width: 100%;
  overflow: hidden;
  border: 2px solid var(--cizgi);
  border-radius: 10px;
  background: var(--zemin);
}

.ekran {
  position: absolute;
  top: 0;
  left: 0;
  transform-origin: top left;
  overflow: hidden;
  pointer-events: none;
}

.bos {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 1.6rem;
  color: var(--soluk);
}

.bos p {
  margin: 0;
}

.ikon {
  font-size: 4rem;
}
</style>
