<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'acik-uclu'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

const gonderilen = computed(() => (props.etkinlik?.cevap as string | null) ?? '')
const metin = ref(gonderilen.value)
const sinir = computed(() => props.sahne.uzunluk ?? 280)
</script>

<template>
  <form class="ogr" @submit.prevent="metin.trim() && emit('gonder', metin)">
    <h2 class="ogr-soru">{{ sahne.soru }}</h2>
    <textarea v-model="metin" class="girdi" :maxlength="sinir" rows="4" :disabled="!etkinlik?.acik" placeholder="Cevabını yaz…" />
    <div class="satir">
      <span class="soluk mono">{{ metin.length }}/{{ sinir }}</span>
      <button class="dugme dugme--ana dugme--buyuk" :disabled="!metin.trim() || metin.trim() === gonderilen || !etkinlik?.acik">
        {{ gonderilen ? 'Güncelle' : 'Gönder' }}
      </button>
    </div>
    <p v-if="gonderilen && metin.trim() === gonderilen" class="ogr-durum ogr-durum--iyi">Cevabın alındı.</p>
    <p v-if="!etkinlik?.acik" class="ogr-durum">Cevaplar kapandı.</p>
  </form>
</template>

<style scoped>
.satir {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
