<script setup lang="ts">
import type { Bolge, SahneOf } from '#shared/ders'
import type { OgrenciEtkinlik } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'isaretle'>; etkinlik: OgrenciEtkinlik | null }>()
const emit = defineEmits<{ gonder: [veri: unknown] }>()

// Öğrenciye bölgeler gelmez; sadece kaç tane olduğu (bolgeSayisi) gelir.
const bolgeSayisi = computed(() => (props.sahne as any).bolgeSayisi as number)
const ust = computed(() => props.sahne.enFazla ?? bolgeSayisi.value + 3)
const gonderilen = computed(() => props.etkinlik?.cevap as { x: number; y: number }[] | null)
const geri = computed(
  () => props.etkinlik?.geriBildirim as { bulunan: number; toplam: number; puan: number; isabet: boolean[] | null } | null,
)
const bolgeler = computed(() => (props.etkinlik?.aciklama as { bolgeler: Bolge[] } | null)?.bolgeler ?? null)
const isaretler = ref<{ x: number; y: number }[]>([])

const noktalar = computed(() => {
  if (gonderilen.value) {
    return gonderilen.value.map((n, i) => ({
      ...n,
      tur: geri.value?.isabet ? (geri.value.isabet[i] ? ('iyi' as const) : ('kotu' as const)) : ('benim' as const),
    }))
  }
  return isaretler.value.map(n => ({ ...n, tur: 'benim' as const }))
})

function tik(n: { x: number; y: number }) {
  if (gonderilen.value || !props.etkinlik?.acik) return
  // Var olan işarete yakın dokunuş onu kaldırır
  const i = isaretler.value.findIndex(m => Math.hypot(m.x - n.x, m.y - n.y) < 4)
  if (i >= 0) isaretler.value.splice(i, 1)
  else if (isaretler.value.length < ust.value) isaretler.value.push(n)
}
</script>

<template>
  <div class="ogr">
    <h2 v-if="sahne.soru" class="ogr-soru">{{ sahne.soru }}</h2>
    <p class="soluk">{{ bolgeSayisi }} şüpheli nokta var. Dokunarak işaretle, tekrar dokunarak kaldır.</p>
    <IsaretGorseli :src="sahne.gorsel" :noktalar="noktalar" :bolgeler="bolgeler" :tiklanabilir="!gonderilen && etkinlik?.acik" @tik="tik" />

    <template v-if="!gonderilen">
      <button class="dugme dugme--ana dugme--buyuk" :disabled="!isaretler.length || !etkinlik?.acik" @click="emit('gonder', isaretler)">
        Gönder ({{ isaretler.length }}/{{ ust }})
      </button>
    </template>
    <p v-else-if="geri" class="ogr-durum" :class="geri.bulunan === geri.toplam ? 'ogr-durum--iyi' : ''">
      {{ geri.toplam }} noktadan {{ geri.bulunan }} tanesini buldun.<template v-if="geri.puan"> +{{ geri.puan }} puan</template>
    </p>
    <ul v-if="bolgeler" class="aciklamalar">
      <li v-for="(b, i) in bolgeler.filter(b => b.aciklama)" :key="i">{{ b.aciklama }}</li>
    </ul>
    <p v-if="!etkinlik?.acik && !gonderilen" class="ogr-durum">Gönderim kapandı.</p>
  </div>
</template>

<style scoped>
.aciklamalar {
  margin: 0;
  padding-left: 1.2rem;
  display: grid;
  gap: 0.35rem;
}
</style>
