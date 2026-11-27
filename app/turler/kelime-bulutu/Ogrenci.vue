<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'kelime-bulutu'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

const adet = computed(() => props.sahne.enFazla ?? 3)
const gonderilen = computed(() => (props.etkinlik?.cevap as string[] | null) ?? [])
const kutular = ref<string[]>(Array.from({ length: adet.value }, (_, i) => gonderilen.value[i] ?? ''))
const dolu = computed(() => kutular.value.map(k => k.trim()).filter(Boolean))
</script>

<template>
  <form class="ogr" @submit.prevent="dolu.length && emit('gonder', dolu)">
    <h2 class="ogr-soru">{{ sahne.soru }}</h2>
    <p class="soluk">En fazla {{ adet }} kelime.</p>
    <input
      v-for="(_, i) in kutular"
      :key="i"
      v-model="kutular[i]"
      class="girdi"
      maxlength="30"
      :placeholder="`${i + 1}. kelime`"
      :disabled="!etkinlik?.acik"
      autocomplete="off"
    >
    <button class="dugme dugme--ana dugme--buyuk" :disabled="!dolu.length || !etkinlik?.acik">
      {{ gonderilen.length ? 'Güncelle' : 'Gönder' }}
    </button>
    <p v-if="gonderilen.length" class="ogr-durum ogr-durum--iyi">Gönderdin: {{ gonderilen.join(', ') }}</p>
    <p v-if="!etkinlik?.acik" class="ogr-durum">Cevaplar kapandı.</p>
  </form>
</template>
