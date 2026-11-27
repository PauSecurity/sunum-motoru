<script setup lang="ts">
import type { EtkinlikGorunumu, OzelDurum, Rol, SiraSatiri, Yuz } from '#shared/protokol'
import Sunum from '~/turler/Sunum.vue'
import { sahneBilesenleri } from '~/turler'

// Projeksiyon yüzü: sahne ekranında, sunum modunda ve panel önizlemesinde aynı bileşen.
defineProps<{
  yuz: Yuz
  etkinlik?: EtkinlikGorunumu | null
  ozel?: OzelDurum | null
  siralama?: SiraSatiri[] | null
  bolumler?: { ad: string; ilkAdim: number }[]
  rol: Rol
  onizleme?: boolean
  tiklanabilir?: boolean
}>()
const emit = defineEmits<{ git: [no: number] }>()
</script>

<template>
  <div class="sahne-kutu">
    <Transition name="slayt" mode="out-in">
      <div :key="yuz.id" class="sahne-ic">
        <OzelSahne
          v-if="yuz.sahne.tur === 'ozel'"
          :sahne="yuz.sahne"
          :etkinlik-id="yuz.etkinlikId"
          :yuz="onizleme ? 'panel' : 'sahne'"
          :rol="rol"
          :ozel="ozel ?? null"
          :onizleme="onizleme"
        />
        <component
          :is="sahneBilesenleri[yuz.sahne.tur]"
          v-else-if="sahneBilesenleri[yuz.sahne.tur]"
          :sahne="yuz.sahne"
          :etkinlik="etkinlik ?? null"
        />
        <Sunum
          v-else
          :sahne="yuz.sahne"
          :bolumler="bolumler"
          :siralama="siralama"
          :tiklanabilir="tiklanabilir"
          :oynat="!onizleme"
          @git="emit('git', $event)"
        />
      </div>
    </Transition>
    <!-- Süreli soru: slayt gösterilirken bile süre akıyor; ekranda görünsün -->
    <Sayac
      v-if="etkinlik?.sure && etkinlik.acik && etkinlik.asama === 'cevap'"
      :key="etkinlik.baslangic"
      :baslangic="etkinlik.baslangic"
      :sure="etkinlik.sure"
      olcek="sahne"
    />
  </div>
</template>

<style scoped>
.sahne-ic {
  position: absolute;
  inset: 0;
}

.slayt-enter-active,
.slayt-leave-active {
  transition: opacity 0.18s, transform 0.18s;
}

.slayt-enter-from {
  opacity: 0;
  transform: translateX(1.5rem);
}

.slayt-leave-to {
  opacity: 0;
  transform: translateX(-1.5rem);
}
</style>
