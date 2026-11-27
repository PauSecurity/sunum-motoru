<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'bayrak'>; etkinlik: OgretmenEtkinlik }>()
const cevaplar = computed(() => [...props.etkinlik.cevaplar].sort((a, b) => b.zaman - a.zaman))
</script>

<template>
  <div>
    <p class="soluk kucuk">Cevap: <code>{{ Array.isArray(sahne.cevap) ? sahne.cevap.join(' | ') : sahne.cevap }}</code></p>
    <table class="tablo">
      <tr v-for="c in cevaplar" :key="c.ogrenciId">
        <td>{{ c.ad }}</td>
        <td class="mono" :class="c.dogru ? 'iyi' : 'kotu'">{{ c.veri }}</td>
        <td class="mono soluk">{{ c.puan || '' }}</td>
      </tr>
    </table>
  </div>
</template>

<style scoped>
.kucuk {
  margin: 0 0 0.5rem;
  font-size: 0.85rem;
}

.tablo {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.tablo td {
  padding: 0.3rem 0.4rem;
  border-bottom: 1px solid var(--cizgi);
  overflow-wrap: anywhere;
}

.iyi {
  color: var(--basari);
}

.kotu {
  color: var(--hata);
}
</style>
