<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'kelime-bulutu'>; etkinlik: EtkinlikGorunumu | null }>()
const kelimeler = computed(() => ((props.etkinlik?.ozet as { kelimeler: { k: string; n: number }[] } | null)?.kelimeler ?? []))
</script>

<template>
  <div class="etk">
    <h2 class="etk-soru">{{ sahne.soru }}</h2>
    <div class="etk-govde">
      <KelimeBulutu :kelimeler="kelimeler" />
    </div>
    <div class="etk-alt">
      <span />
      <span>{{ etkinlik?.katilan ?? 0 }} kişi</span>
    </div>
  </div>
</template>
