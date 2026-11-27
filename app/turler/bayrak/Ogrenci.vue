<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'bayrak'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

const geri = computed(() => props.etkinlik?.geriBildirim as { dogru: boolean; sira: number | null; deneme: number } | null)
const cozum = computed(() => (props.etkinlik?.aciklama as { cevap: string } | null)?.cevap)
const deneme = ref('')
const sallan = ref(false)

// Yanlış denemede kutuyu salla
watch(
  () => geri.value?.deneme,
  (yeni, eski) => {
    if (yeni && yeni !== eski && !geri.value?.dogru) {
      sallan.value = false
      requestAnimationFrame(() => (sallan.value = true))
    }
  },
)
</script>

<template>
  <form class="ogr" @submit.prevent="deneme.trim() && emit('gonder', deneme)">
    <h2 class="ogr-soru">{{ sahne.soru }}</h2>
    <p v-if="sahne.ipucu" class="soluk">İpucu: {{ sahne.ipucu }}</p>

    <template v-if="!geri?.dogru">
      <input
        v-model="deneme"
        class="girdi mono"
        :class="{ sallan }"
        :placeholder="sahne.bicim ?? 'Cevap'"
        :disabled="!etkinlik?.acik"
        autocomplete="off"
        autocapitalize="off"
        spellcheck="false"
        maxlength="200"
        @animationend="sallan = false"
      >
      <button class="dugme dugme--ana dugme--buyuk" :disabled="!deneme.trim() || !etkinlik?.acik">Dene</button>
      <p v-if="geri && !geri.dogru" class="ogr-durum ogr-durum--kotu">Olmadı. {{ geri.deneme }}. deneme.</p>
    </template>
    <p v-else class="ogr-durum ogr-durum--iyi">
      Çözdün! {{ geri.sira }}. sıradasın.
    </p>
    <p v-if="cozum" class="ogr-durum">Cevap: <code>{{ cozum }}</code></p>
    <p v-if="!etkinlik?.acik" class="ogr-durum">Denemeler kapandı.</p>
  </form>
</template>

<style scoped>
.sallan {
  animation: sallan 0.35s;
  border-color: var(--hata);
}

@keyframes sallan {
  25% { transform: translateX(-6px); }
  50% { transform: translateX(6px); }
  75% { transform: translateX(-3px); }
}
</style>
