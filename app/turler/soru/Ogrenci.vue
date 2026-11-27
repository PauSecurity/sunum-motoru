<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'soru'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

const cevap = computed(() => props.etkinlik?.cevap as number | number[] | null)
const dogrular = computed(() => (props.etkinlik?.aciklama as { dogru: number[] } | null)?.dogru ?? null)
const geri = computed(() => props.etkinlik?.geriBildirim as { dogru: boolean; puan: number } | null)
const sureBitti = ref(false)
const secim = ref<number[]>([])

const coklu = computed(() => !!props.sahne.coklu || (Array.isArray(props.sahne.dogru) && props.sahne.dogru.length > 1))

watch(
  () => [props.etkinlik?.baslangic, props.etkinlik?.acik, props.etkinlik?.asama],
  () => {
    if (props.etkinlik?.acik) sureBitti.value = false
  },
)
// Süreli soru geldiğinde telefon titresin; fark edilmeden süre akmasın
onMounted(() => {
  if (props.sahne.sure && props.etkinlik?.acik && cevap.value == null) navigator.vibrate?.([140, 70, 140])
})
const kilitli = computed(() => cevap.value != null || !props.etkinlik?.acik || sureBitti.value || !!dogrular.value)

function tikla(i: number) {
  if (kilitli.value) return
  if (!coklu.value) {
    emit('gonder', i)
    return
  }
  secim.value = secim.value.includes(i) ? secim.value.filter(x => x !== i) : [...secim.value, i]
}

function gonder() {
  if (kilitli.value || !secim.value.length) return
  emit('gonder', secim.value)
}

function seciliMi(i: number) {
  if (cevap.value != null) {
    return Array.isArray(cevap.value) ? cevap.value.includes(i) : cevap.value === i
  }
  return secim.value.includes(i)
}
</script>

<template>
  <div class="ogr">
    <Sayac
      v-if="sahne.sure && etkinlik && cevap == null && !dogrular"
      :key="etkinlik.baslangic"
      :baslangic="etkinlik.baslangic"
      :sure="sahne.sure"
      olcek="ogrenci"
      @bitti="sureBitti = true"
    />
    <div class="ust">
      <h2 class="ogr-soru">{{ sahne.soru }}</h2>
    </div>
    <p v-if="coklu && cevap == null && !dogrular" class="soluk">Birden çok seçenek seçebilirsin.</p>

    <button
      v-for="(s, i) in sahne.secenekler"
      :key="i"
      class="secenek"
      :class="{
        'secenek--secili': seciliMi(i),
        'secenek--dogru': dogrular?.includes(i),
        'secenek--yanlis': dogrular && !dogrular.includes(i),
      }"
      :style="{ '--renk': secenekRengi(i) }"
      :disabled="kilitli"
      @click="tikla(i)"
    >
      <span class="mono">{{ harf(i) }}</span> {{ s }}
    </button>

    <button
      v-if="coklu && cevap == null && !dogrular"
      class="dugme dugme--ana dugme--buyuk"
      :disabled="kilitli || !secim.length"
      @click="gonder"
    >
      Cevabı Gönder
    </button>

    <p v-if="geri" class="ogr-durum" :class="geri.dogru ? 'ogr-durum--iyi' : 'ogr-durum--kotu'">
      {{ geri.dogru ? 'Doğru!' : 'Yanlış.' }}<template v-if="geri.puan"> +{{ geri.puan }} puan</template>
    </p>
    <p v-else-if="cevap != null" class="ogr-durum ogr-durum--iyi">Cevabın alındı. Sonucu bekle.</p>
    <p v-else-if="sureBitti" class="ogr-durum ogr-durum--kotu">Süre doldu.</p>
    <p v-else-if="!etkinlik?.acik" class="ogr-durum">Cevaplar kapandı.</p>
  </div>
</template>

<style scoped>
.ust {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}
</style>
