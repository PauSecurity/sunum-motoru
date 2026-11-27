<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'acik-uclu'>; etkinlik: EtkinlikGorunumu | null }>()
const secili = computed(() => ((props.etkinlik?.ozet as { secili: string[] } | null)?.secili ?? []))
</script>

<template>
  <div class="etk">
    <h2 class="etk-soru">{{ sahne.soru }}</h2>
    <div class="etk-govde">
      <TransitionGroup v-if="secili.length" tag="div" name="kart" class="cevap-izgara">
        <blockquote v-for="(c, i) in secili" :key="c + i" class="cevap-karti">{{ c }}</blockquote>
      </TransitionGroup>
    </div>
    <div class="etk-alt">
      <span />
      <span>{{ etkinlik?.katilan ?? 0 }} cevap</span>
    </div>
  </div>
</template>

<style scoped>
.cevap-izgara {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(36cqw, 100%), 1fr));
  gap: 1.6cqmin;
  max-height: 100%;
  overflow: hidden;
}

.cevap-karti {
  margin: 0;
  padding: 2cqmin 2.4cqmin;
  font-size: min(2.4cqw, 4.6cqh);
  line-height: 1.35;
  background: var(--yuzey);
  border-left: 0.5cqmin solid var(--vurgu);
  border-radius: 8px;
  overflow-wrap: anywhere;
}

.kart-enter-from {
  opacity: 0;
  transform: translateY(1rem);
}

.kart-enter-active {
  transition: all 0.3s;
}
</style>
