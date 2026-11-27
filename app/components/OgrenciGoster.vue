<script setup lang="ts">
import type { OgrenciDurumu, Yuz } from '#shared/protokol'
import Sunum from '~/turler/Sunum.vue'
import { ogrenciBilesenleri } from '~/turler'

// Öğrenci cihazındaki yüz: etkileşimli türler dokunmatik arayüzle, sunum türleri
// ekrana sığacak şekilde (ayna) gösterilir.
const props = defineProps<{ yuz: Yuz; durum: OgrenciDurumu; onizleme?: boolean }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()
const bilesen = computed(() => ogrenciBilesenleri[props.yuz.sahne.tur])
</script>

<template>
  <div v-if="yuz.sahne.tur === 'ozel'" class="ogr-tam">
    <OzelSahne
      :sahne="yuz.sahne"
      :etkinlik-id="yuz.etkinlikId"
      yuz="ogrenci"
      rol="ogrenci"
      :ozel="durum.ozel"
      :ben="{ id: durum.ben.id, ad: durum.ben.ad, grup: durum.ben.grup }"
      :onizleme="onizleme"
    />
  </div>
  <component :is="bilesen" v-else-if="bilesen" :sahne="yuz.sahne" :etkinlik="durum.etkinlik" @gonder="emit('gonder', $event)" />
  <div v-else class="ogr-tam">
    <div class="sahne-kutu">
      <Sunum :sahne="yuz.sahne" :bolumler="durum.oda.bolumler" :siralama="durum.siralama" :oynat="!onizleme" />
    </div>
  </div>
</template>

<style scoped>
.ogr-tam {
  position: relative;
  height: 100%;
}
</style>
