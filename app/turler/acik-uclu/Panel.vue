<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik, OgretmenKomutu } from '#shared/protokol'

const props = defineProps<{ sahne: SahneOf<'acik-uclu'>; etkinlik: OgretmenEtkinlik }>()
const emit = defineEmits<{ komut: [k: OgretmenKomutu] }>()

const siraliCevaplar = computed(() => [...props.etkinlik.cevaplar].sort((a, b) => b.zaman - a.zaman))
</script>

<template>
  <div>
    <p class="soluk ipucu">
      Sonuçlar aşamasında tüm cevaplar <b>anonim</b> olarak projeksiyonda görünür. Sadece belirli cevapları yansıtmak istersen üzerlerine tıkla.
    </p>
    <ul class="cevaplar">
      <li v-for="(c, i) in siraliCevaplar" :key="c.ogrenciId">
        <button
          class="cevap"
          :class="{ secili: etkinlik.secili.includes(c.ogrenciId) }"
          @click="emit('komut', { ad: 'sec', id: etkinlik.id, ogrenciId: c.ogrenciId })"
        >
          <span class="kim">Anonim #{{ siraliCevaplar.length - i }}</span>
          <span class="ne">{{ c.veri }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ipucu {
  margin: 0 0 0.5rem;
  font-size: 0.85rem;
}

.cevaplar {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 0.4rem;
}

.cevap {
  display: grid;
  gap: 0.15rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  text-align: left;
  background: var(--zemin);
  border: 1px solid var(--cizgi);
  border-radius: 8px;
}

.cevap.secili {
  border-color: var(--vurgu);
  background: color-mix(in srgb, var(--vurgu) 12%, var(--zemin));
}

.kim {
  font-size: 0.75rem;
  color: var(--soluk);
}

.ne {
  overflow-wrap: anywhere;
}
</style>
