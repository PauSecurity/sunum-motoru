<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'kelime-bulutu'>; etkinlik: OgretmenEtkinlik }>()
const kelimeler = computed(() => ((props.etkinlik.ozetTam as { kelimeler: { k: string; n: number }[] } | null)?.kelimeler ?? []))
</script>

<template>
  <ul class="liste">
    <li v-for="k in kelimeler" :key="k.k"><span>{{ k.k }}</span><span class="mono soluk">{{ k.n }}</span></li>
    <li v-if="!kelimeler.length" class="soluk">Henüz kelime yok.</li>
  </ul>
</template>

<style scoped>
.liste {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.liste li {
  display: flex;
  gap: 0.4rem;
  padding: 0.25rem 0.6rem;
  background: var(--zemin);
  border: 1px solid var(--cizgi);
  border-radius: 999px;
}
</style>
