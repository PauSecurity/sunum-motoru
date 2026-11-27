<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'bayrak'>; etkinlik: EtkinlikGorunumu | null }>()
const ozet = computed(() => props.etkinlik?.ozet as { cozenler: { ad: string; sira: number }[]; deneyen: number } | null)
const cevap = computed(() => (props.etkinlik?.aciklama as { cevap: string } | null)?.cevap)
</script>

<template>
  <div class="etk">
    <h2 class="etk-soru">{{ sahne.soru }}</h2>
    <p v-if="sahne.bicim" class="bicim mono">{{ sahne.bicim }}</p>
    <div class="etk-govde">
      <p v-if="cevap" class="cozum mono">{{ cevap }}</p>
      <ol v-if="ozet?.cozenler.length" class="cozenler">
        <TransitionGroup name="cozen">
          <li v-for="c in ozet.cozenler" :key="c.sira"><span class="mono">{{ c.sira }}.</span> {{ c.ad }}</li>
        </TransitionGroup>
      </ol>
    </div>
    <div class="etk-alt">
      <span>{{ sahne.puan ? `${sahne.puan} puan` : '' }}</span>
      <span>{{ ozet?.cozenler.length ?? 0 }} çözen · {{ etkinlik?.katilan ?? 0 }} deneyen</span>
    </div>
  </div>
</template>

<style scoped>
.bicim {
  margin: 0;
  font-size: min(2.4cqw, 4.6cqh);
  color: var(--vurgu);
}

.cozum {
  margin: 0 0 2cqh;
  padding: 1.5cqmin 2cqmin;
  font-size: min(3.4cqw, 6.5cqh);
  border: 2px solid var(--basari);
  border-radius: 8px;
  color: var(--basari);
  width: fit-content;
}

.cozenler {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  gap: 1.2cqmin;
  font-size: min(2.4cqw, 4.6cqh);
}

.cozenler li {
  padding: 1cqmin 2cqmin;
  background: var(--yuzey);
  border: 1px solid var(--basari);
  border-radius: 999px;
}

.cozen-enter-from {
  opacity: 0;
  transform: scale(0.6);
}

.cozen-enter-active {
  transition: all 0.35s;
}
</style>
