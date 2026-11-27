<script setup lang="ts">
import type { Bolge, SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'isaretle'>; etkinlik: EtkinlikGorunumu | null }>()
const ozet = computed(() => props.etkinlik?.ozet as { tiklar: { x: number; y: number }[]; gonderen: number } | null)
const bolgeler = computed(() => (props.etkinlik?.aciklama as { bolgeler: Bolge[] } | null)?.bolgeler ?? null)
const noktalar = computed(() => (ozet.value?.tiklar ?? []).map(t => ({ ...t, tur: 'diger' as const })))
</script>

<template>
  <div class="etk">
    <h2 v-if="sahne.soru" class="etk-soru">{{ sahne.soru }}</h2>
    <div class="etk-govde">
      <IsaretGorseli :src="sahne.gorsel" :noktalar="noktalar" :bolgeler="bolgeler" doldur />
    </div>
    <div class="etk-alt">
      <span>{{ (sahne as any).bolgeSayisi ?? sahne.bolgeler?.length }} şüpheli nokta var</span>
      <span>{{ etkinlik?.katilan ?? 0 }} gönderen</span>
    </div>
  </div>
</template>
