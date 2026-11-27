<script setup lang="ts">
import { etkinlikSahnesi, sahneYuzu, type Sahne, type YukluDers } from '#shared/ders'

// Dersin adımları. Tek tık: "Sıradaki"ye hazırla. Çift tık: hemen yayınla.
const props = defineProps<{ ders: YukluDers; canli: number; secili: number | null }>()
const emit = defineEmits<{ sec: [no: number]; yayinla: [no: number] }>()

function etiket(s: Sahne) {
  const k = s as any
  return String(k.baslik ?? k.soru ?? k.metin ?? k.ad ?? s.tur).split('\n')[0] ?? ''
}

const liste = ref<HTMLElement | null>(null)
watch(
  () => props.canli,
  async () => {
    await nextTick()
    liste.value?.querySelector('.canli')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  },
)
</script>

<template>
  <nav ref="liste" class="akis">
    <p class="ipucu soluk">Tıkla: sıradakine al · Çift tıkla: hemen yayınla</p>
    <section v-for="(b, bi) in ders.bolumler" :key="bi">
      <h3>{{ b.ad }}</h3>
      <ol>
        <li v-for="a in ders.adimlar.filter(a => a.bolumNo === bi)" :key="a.id">
          <button
            class="adim"
            :class="{ canli: a.no === canli, secili: a.no === secili }"
            @click="emit('sec', a.no)"
            @dblclick="emit('yayinla', a.no)"
          >
            <span class="no mono">{{ a.no + 1 }}</span>
            <span class="ad">{{ etiket(sahneYuzu(a)) }}</span>
            <span v-if="a.no === canli" class="rozet canli-rozet">CANLI</span>
            <span v-else-if="a.no === secili" class="rozet">SIRADA</span>
            <span v-else class="isaretler">
              <span v-if="etkinlikSahnesi(a)" title="Etkileşimli">★</span>
              <span v-if="a.ogrenci" title="Öğrenciye ayrı içerik">📱</span>
            </span>
          </button>
        </li>
      </ol>
    </section>
  </nav>
</template>

<style scoped>
.akis {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

.ipucu {
  margin: 0;
  font-size: 0.75rem;
}

h3 {
  margin: 0 0 0.35rem;
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--soluk);
}

ol {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 2px;
}

.adim {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.4rem 0.5rem;
  text-align: left;
  font-size: 0.9rem;
  background: none;
  border: 1px solid transparent;
  border-radius: 6px;
  user-select: none;
}

.adim:hover {
  background: var(--yuzey-2);
}

.adim.canli {
  border-color: var(--hata);
  background: color-mix(in srgb, var(--hata) 10%, transparent);
}

.adim.secili {
  border-color: var(--vurgu);
}

.no {
  width: 1.8rem;
  flex: none;
  font-size: 0.75rem;
  color: var(--soluk);
}

.ad {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.isaretler {
  display: flex;
  gap: 0.2rem;
  font-size: 0.75rem;
  color: var(--vurgu);
}

.rozet {
  padding: 0 0.35rem;
  border-radius: 4px;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  color: var(--vurgu-uzeri);
  background: var(--vurgu);
}

.canli-rozet {
  color: #fff;
  background: var(--hata);
}
</style>
