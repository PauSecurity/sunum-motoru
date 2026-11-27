<script setup lang="ts">
import QRCode from 'qrcode'

// Katılım adresi ve QR. Tünel adresi varsa o, yoksa bu sayfanın adresi kullanılır.
const props = defineProps<{ kod: string; adres: string | null; buyuk?: boolean }>()

const baglanti = computed(() => `${(props.adres || location.origin).replace(/\/$/, '')}/katil?kod=${props.kod}`)
const gorunenAdres = computed(() => (props.adres || location.origin).replace(/^https?:\/\//, '').replace(/\/$/, ''))
const svg = ref('')

watch(
  baglanti,
  async b => {
    svg.value = await QRCode.toString(b, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0c1117', light: '#ffffff' } })
  },
  { immediate: true },
)
</script>

<template>
  <div class="katilim" :class="{ buyuk }">
    <!-- SVG qrcode kütüphanesinin kendi çıktısı -->
    <!-- eslint-disable-next-line vue/no-v-html -->
    <div class="qr" v-html="svg" />
    <div class="bilgi">
      <p class="soluk">Telefondan gir:</p>
      <p class="adres mono">{{ gorunenAdres }}</p>
      <p class="soluk">Oda kodu</p>
      <p class="kod mono">{{ kod }}</p>
    </div>
  </div>
</template>

<style scoped>
.katilim {
  display: flex;
  align-items: center;
  gap: 1.5rem;
}

.qr {
  width: 10rem;
  flex: none;
  padding: 0.5rem;
  background: #fff;
  border-radius: 10px;
}

.qr :deep(svg) {
  display: block;
  width: 100%;
  height: auto;
}

.bilgi p {
  margin: 0;
}

.adres {
  margin-bottom: 0.75rem !important;
  font-size: 1.1rem;
  color: var(--vurgu);
  overflow-wrap: anywhere;
}

.kod {
  font-size: 2.5rem;
  letter-spacing: 0.15em;
  color: var(--vurgu);
}

.buyuk {
  flex-direction: column;
  text-align: center;
  gap: 2.5rem;
}

.buyuk .qr {
  width: min(42vh, 80vw);
  padding: 1rem;
}

.buyuk .adres {
  font-size: clamp(1.25rem, 3vw, 2.25rem);
}

.buyuk .kod {
  font-size: clamp(3rem, 9vw, 7rem);
}
</style>
