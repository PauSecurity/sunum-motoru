<script setup lang="ts">
// Süreli sorular için geri sayım (sunucu saatine göre). İki boyutta çizilir:
// "sahne" projeksiyonda (cq birimleri), "ogrenci" telefonda (rem). Üstte akan bir şerit +
// büyük saniye sayısı; son anlarda renk değişir ve titrer, ki süre olduğu kaçırılmasın.
const props = defineProps<{ baslangic: number; sure: number; olcek?: 'sahne' | 'ogrenci' }>()
const emit = defineEmits<{ bitti: [] }>()

const simdi = ref(sunucuSimdi())
const gecen = computed(() => (simdi.value - props.baslangic) / 1000)
const kalan = computed(() => Math.max(0, Math.ceil(props.sure - gecen.value)))
const oran = computed(() => Math.min(1, Math.max(0, 1 - gecen.value / props.sure)))
const durum = computed(() => (kalan.value === 0 ? 'bitti' : oran.value <= 0.25 ? 'az' : oran.value <= 0.5 ? 'orta' : 'bol'))
let zaman: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  zaman = setInterval(() => (simdi.value = sunucuSimdi()), 100)
})
onBeforeUnmount(() => clearInterval(zaman))
watch(() => props.baslangic, () => {
  simdi.value = sunucuSimdi()
})
watch(kalan, k => k === 0 && emit('bitti'), { immediate: true })
</script>

<template>
  <div class="sayac" :class="[`sayac--${olcek ?? 'sahne'}`, `sayac--${durum}`]" role="timer">
    <div class="sayac-ust">
      <span class="sayac-etiket">⏱ SÜRELİ SORU</span>
      <span class="sayac-sayi">{{ kalan === 0 ? 'Süre doldu' : `${kalan} sn` }}</span>
    </div>
    <div class="sayac-yol"><div class="sayac-dolgu" :style="{ width: `${oran * 100}%` }" /></div>
  </div>
</template>

<style scoped>
.sayac {
  --sr: var(--vurgu);
  display: grid;
  border: 2px solid var(--sr);
  background: color-mix(in srgb, var(--sr) 14%, var(--yuzey));
  color: var(--sr);
  font-family: var(--mono);
  font-weight: 800;
  overflow: hidden;
  transition: border-color 0.3s, background 0.3s, color 0.3s;
}

.sayac--orta {
  --sr: var(--uyari);
}

.sayac--az,
.sayac--bitti {
  --sr: var(--hata);
}

.sayac--az {
  animation: titre 0.5s ease-in-out infinite;
}

.sayac-ust {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1em;
}

.sayac-yol {
  background: color-mix(in srgb, var(--sr) 20%, transparent);
}

.sayac-dolgu {
  height: 100%;
  background: var(--sr);
  transition: width 0.1s linear, background 0.3s;
}

/* Projeksiyon: sağ üst köşede büyük rozet */
.sayac--sahne {
  position: absolute;
  top: 2.4cqh;
  right: 2.4cqw;
  z-index: 30;
  min-width: min(24cqw, 44cqh);
  padding: 1.2cqh 1.6cqw 0;
  border-radius: 2cqmin;
  font-size: min(2.2cqw, 4cqh);
  box-shadow: 0 0 4cqmin color-mix(in srgb, var(--sr) 35%, transparent);
}

.sayac--sahne .sayac-sayi {
  font-size: 1.9em;
  line-height: 1;
}

.sayac--sahne .sayac-etiket {
  font-size: 0.7em;
  letter-spacing: 0.08em;
}

.sayac--sahne .sayac-yol {
  height: 1.2cqh;
  margin: 1cqh -1.6cqw 0;
}

/* Telefon: soru başlığının üstünde tam genişlikte şerit */
.sayac--ogrenci {
  padding: 0.55rem 0.9rem 0;
  border-radius: 12px;
  font-size: 0.95rem;
}

.sayac--ogrenci .sayac-sayi {
  font-size: 1.9rem;
  line-height: 1.1;
}

.sayac--ogrenci .sayac-etiket {
  font-size: 0.8rem;
  letter-spacing: 0.06em;
}

.sayac--ogrenci .sayac-yol {
  height: 0.5rem;
  margin: 0.45rem -0.9rem 0;
}

@keyframes titre {
  50% {
    transform: scale(1.03);
  }
}
</style>
