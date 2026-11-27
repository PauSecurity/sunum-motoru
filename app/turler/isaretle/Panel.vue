<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'isaretle'>; etkinlik: OgretmenEtkinlik }>()
const noktalar = computed(() =>
  ((props.etkinlik.ozetTam as { tiklar: { x: number; y: number }[] } | null)?.tiklar ?? []).map(t => ({
    ...t,
    tur: 'diger' as const,
  })),
)
const sirali = computed(() => [...props.etkinlik.cevaplar].sort((a, b) => b.puan - a.puan))
</script>

<template>
  <div class="isaret-panel">
    <IsaretGorseli :src="sahne.gorsel" :noktalar="noktalar" :bolgeler="sahne.bolgeler" />
    <table class="tablo">
      <tr v-for="c in sirali" :key="c.ogrenciId">
        <td>{{ c.ad }}</td>
        <td class="mono">{{ (c.veri as any[]).length }} işaret</td>
        <td class="mono soluk">{{ c.puan || '' }}</td>
      </tr>
    </table>
  </div>
</template>

<style scoped>
.isaret-panel {
  display: grid;
  gap: 0.75rem;
}

.tablo {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}

.tablo td {
  padding: 0.3rem 0.4rem;
  border-bottom: 1px solid var(--cizgi);
}
</style>
