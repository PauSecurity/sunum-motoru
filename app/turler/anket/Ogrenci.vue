<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'anket'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

const gonderilen = computed<number[]>(() => {
  const c = props.etkinlik?.cevap
  return c == null ? [] : Array.isArray(c) ? c : [c as number]
})
const secim = ref<number[]>([...gonderilen.value])
watch(gonderilen, g => (secim.value = [...g]))

function tikla(i: number) {
  if (!props.etkinlik?.acik) return
  if (!props.sahne.coklu) {
    secim.value = [i]
    emit('gonder', i)
    return
  }
  secim.value = secim.value.includes(i) ? secim.value.filter(x => x !== i) : [...secim.value, i]
}

const degisti = computed(() => [...secim.value].sort().join() !== [...gonderilen.value].sort().join())
</script>

<template>
  <div class="ogr">
    <h2 class="ogr-soru">{{ sahne.soru }}</h2>
    <p v-if="sahne.coklu" class="soluk">Birden çok seçebilirsin.</p>

    <template v-if="!etkinlik?.ozet">
      <button
        v-for="(s, i) in sahne.secenekler"
        :key="i"
        class="secenek"
        :class="{ 'secenek--secili': secim.includes(i) }"
        :style="{ '--renk': secenekRengi(i) }"
        :disabled="!etkinlik?.acik"
        @click="tikla(i)"
      >
        <span class="mono">{{ harf(i) }}</span> {{ s }}
      </button>
      <button v-if="sahne.coklu" class="dugme dugme--ana dugme--buyuk" :disabled="!secim.length || !degisti || !etkinlik?.acik" @click="emit('gonder', secim)">
        {{ gonderilen.length ? 'Güncelle' : 'Gönder' }}
      </button>
    </template>
    <div v-else class="sonuc-kutu">
      <Cubuklar :secenekler="sahne.secenekler" :sayilar="(etkinlik.ozet as any).sayilar" :benim="gonderilen" />
    </div>

    <p v-if="gonderilen.length && !degisti" class="ogr-durum ogr-durum--iyi">Cevabın alındı{{ etkinlik?.acik ? ', istersen değiştirebilirsin' : '' }}.</p>
    <p v-if="!etkinlik?.acik" class="ogr-durum">Cevaplar kapandı.</p>
  </div>
</template>

<style scoped>
.sonuc-kutu {
  container-type: inline-size;
}
</style>
