<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik } from '#shared/protokol'

defineProps<{ sahne: SahneOf<'anket'>; etkinlik: OgretmenEtkinlik }>()
</script>

<template>
  <div class="panel-sonuc">
    <Cubuklar :secenekler="sahne.secenekler" :sayilar="(etkinlik.ozetTam as any)?.sayilar" />
  </div>
</template>

<style scoped>
.panel-sonuc {
  container-type: inline-size;
}
</style>
