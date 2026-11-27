<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

defineProps<{ sahne: SahneOf<'anket'>; etkinlik: EtkinlikGorunumu | null }>()
</script>

<template>
  <div class="etk">
    <h2 class="etk-soru">{{ sahne.soru }}</h2>
    <div class="etk-govde">
      <Cubuklar olcekli :secenekler="sahne.secenekler" :sayilar="(etkinlik?.ozet as any)?.sayilar ?? null" />
    </div>
    <div class="etk-alt">
      <span>{{ sahne.coklu ? 'Birden çok seçilebilir' : 'Tek seçim' }}</span>
      <span>{{ etkinlik?.katilan ?? 0 }} cevap</span>
    </div>
  </div>
</template>
