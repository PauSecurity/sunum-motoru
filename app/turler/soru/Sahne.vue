<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { EtkinlikGorunumu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'soru'>; etkinlik: EtkinlikGorunumu | null }>()
const dogrular = computed(() => (props.etkinlik?.aciklama as { dogru: number[] } | null)?.dogru ?? null)
</script>

<template>
  <div class="etk">
    <div class="soru-ust" :class="{ 'soru-ust--sureli': sahne.sure && etkinlik?.acik && !dogrular }">
      <h2 class="etk-soru">{{ sahne.soru }}</h2>
    </div>
    <div class="etk-govde">
      <Cubuklar olcekli :secenekler="sahne.secenekler" :sayilar="(etkinlik?.ozet as any)?.sayilar ?? null" :dogrular="dogrular" />
    </div>
    <div class="etk-alt">
      <span>{{ sahne.puan ? `${sahne.puan} puan` : '' }}</span>
      <span>{{ etkinlik?.katilan ?? 0 }} cevap</span>
    </div>
  </div>
</template>

<style scoped>
.soru-ust {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 2cqw;
}

.soru-ust--sureli {
  /* Sağ üstteki süre rozetine yer bırak */
  padding-right: min(26cqw, 46cqh);
  min-height: min(14cqw, 22cqh);
}
</style>
