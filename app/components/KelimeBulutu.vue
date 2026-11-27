<script setup lang="ts">
const props = defineProps<{ kelimeler: { k: string; n: number }[] }>()

// Sıklığa göre boyut; sıra karışık görünsün diye kelimeye bağlı sabit bir karıştırma
const liste = computed(() => {
  const enCok = Math.max(1, ...props.kelimeler.map(k => k.n))
  return props.kelimeler
    .map((k, i) => ({ ...k, olcek: 0.6 + (k.n / enCok) * 1.8, renk: secenekRengi(i), anahtar: karma(k.k) }))
    .sort((a, b) => a.anahtar - b.anahtar)
})

function karma(s: string) {
  let h = 0
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0
  return h
}
</script>

<template>
  <div class="bulut">
    <TransitionGroup name="kelime">
      <span
        v-for="k in liste"
        :key="k.k"
        :style="{ fontSize: `calc(${k.olcek} * var(--temel))`, color: k.renk }"
        :title="`${k.n}`"
      >{{ k.k }}</span>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.bulut {
  --temel: min(2.6cqw, 5cqh);
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  align-content: center;
  gap: 0.2em 0.8em;
  height: 100%;
  overflow: hidden;
  line-height: 1.1;
  font-weight: 700;
  text-align: center;
}

span {
  transition: font-size 0.4s ease;
  overflow-wrap: anywhere;
}

.kelime-enter-from {
  opacity: 0;
  transform: scale(0.5);
}

.kelime-enter-active {
  transition: opacity 0.3s, transform 0.3s;
}
</style>
