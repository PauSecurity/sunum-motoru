<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'soru'>; etkinlik: OgretmenEtkinlik }>()
const dogrular = computed(() => (Array.isArray(props.sahne.dogru) ? props.sahne.dogru : [props.sahne.dogru]))
const dogruSayisi = computed(() => props.etkinlik.cevaplar.filter(c => c.dogru).length)
</script>

<template>
  <div class="panel-sonuc">
    <Cubuklar :secenekler="sahne.secenekler" :sayilar="(etkinlik.ozetTam as any)?.sayilar" :dogrular="dogrular" />
    <p class="soluk">Doğru: {{ dogruSayisi }} / {{ etkinlik.cevaplar.length }}</p>
  </div>
</template>

<style scoped>
.panel-sonuc {
  container-type: inline-size;
}
</style>
