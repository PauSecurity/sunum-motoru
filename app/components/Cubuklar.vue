<script setup lang="ts">
// Seçenek başına yatay çubuk. Ölçüler kapsayıcıya göre (cq) olduğundan her ekranda orantılı.
const props = defineProps<{
  secenekler: string[]
  sayilar?: number[] | null
  dogrular?: number[] | null
  benim?: number[] | null
  // Sahne kutusunda (projeksiyon/önizleme) kutuya göre ölçeklen
  olcekli?: boolean
}>()

const enCok = computed(() => Math.max(1, ...(props.sayilar ?? [])))
const toplam = computed(() => (props.sayilar ?? []).reduce((a, b) => a + b, 0))
</script>

<template>
  <ul class="cubuklar" :class="{ olcekli }">
    <li
      v-for="(s, i) in secenekler"
      :key="i"
      :class="{ dogru: dogrular?.includes(i), soluk: dogrular && !dogrular.includes(i), benim: benim?.includes(i) }"
      :style="{ '--renk': secenekRengi(i) }"
    >
      <span class="cubuk-harf">{{ harf(i) }}</span>
      <span class="cubuk-metin">{{ s }}</span>
      <span v-if="sayilar" class="cubuk-sayi">
        {{ sayilar[i] ?? 0 }}<small v-if="toplam"> · %{{ Math.round(((sayilar[i] ?? 0) / toplam) * 100) }}</small>
      </span>
      <span v-if="dogrular?.includes(i)" class="cubuk-dogru-rozet" title="Doğru cevap">✓</span>
      <span
        v-if="sayilar"
        class="cubuk-dolgu"
        :style="{ width: `${((sayilar[i] ?? 0) / enCok) * 100}%` }"
      />
    </li>
  </ul>
</template>

<style scoped>
.cubuklar {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.5rem;
}

.olcekli {
  gap: 1.2cqmin;
}

li {
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.75em;
  padding: 0.6em 0.9em;
  padding-left: calc(0.9em + 0.35em);
  font-size: 1rem;
  font-weight: 600;
  background: var(--yuzey);
  border: 2px solid var(--cizgi);
  border-radius: 8px;
  overflow: hidden;
  isolation: isolate;
  transition: border-color 0.2s, background 0.2s;
}

li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 0.35em;
  background: var(--renk);
  z-index: 1;
  transition: background 0.2s;
}

.olcekli li {
  font-size: min(2.4cqw, 4.4cqh);
}

li.dogru {
  border-color: var(--basari);
  background: color-mix(in srgb, var(--basari) 12%, var(--yuzey));
}

li.dogru::before {
  background: var(--basari);
}

li.dogru .cubuk-harf {
  border-color: var(--basari);
  color: var(--basari);
}

li.soluk {
  opacity: 0.55;
}

li.benim .cubuk-harf {
  background: var(--renk);
  color: var(--vurgu-uzeri);
}

li.dogru.benim .cubuk-harf {
  background: var(--basari);
  color: var(--vurgu-uzeri);
}

.cubuk-harf {
  display: grid;
  place-items: center;
  width: 1.6em;
  height: 1.6em;
  flex: none;
  border-radius: 6px;
  border: 1px solid var(--renk);
  color: var(--renk);
  font-family: var(--mono);
  font-size: 0.85em;
}

.cubuk-metin {
  flex: 1;
}

.cubuk-sayi {
  font-family: var(--mono);
}

.cubuk-sayi small {
  color: var(--soluk);
}

.cubuk-dogru-rozet {
  color: var(--basari);
  font-weight: 800;
  font-size: 1.1em;
  line-height: 1;
  margin-left: 0.3em;
  flex: none;
}

.cubuk-dolgu {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: -1;
  background: color-mix(in srgb, var(--renk) 22%, transparent);
  transition: width 0.4s ease;
}
</style>
