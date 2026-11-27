<script setup lang="ts">
// "Diyagram göster" ile açılan büyük resim katmanı. Dersin sahneler/harita/ sahnesini
// tam ekran bir iframe'de gösterir. Öğretmen elleriyle "buradayız" gösterir; odak gerektirmez.
const props = defineProps<{ dersId: string; kapatilabilir?: boolean }>()
const emit = defineEmits<{ kapat: [] }>()

// Her açılışta taze yükle (ders dosyaları düzenlenmiş olabilir; önbellekte kalmasın)
const ver = Date.now()
const src = computed(
  () => `/ders-dosya/${encodeURIComponent(props.dersId)}/sahneler/harita/index.html?v=${ver}`,
)
</script>

<template>
  <div class="harita-katman">
    <iframe :src="src" title="Ders haritası" loading="eager" />
    <button v-if="kapatilabilir" class="kapat dugme dugme--kucuk" @click="emit('kapat')">Diyagramı kapat ✕</button>
  </div>
</template>

<style scoped>
.harita-katman {
  position: fixed;
  inset: 0;
  z-index: 120;
  background: var(--zemin);
}

.harita-katman iframe {
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--zemin);
}

.kapat {
  position: absolute;
  top: max(0.75rem, env(safe-area-inset-top));
  right: 0.75rem;
}
</style>
