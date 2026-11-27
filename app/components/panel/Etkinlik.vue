<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OgretmenEtkinlik, OgretmenKomutu, OzelDurum } from '#shared/protokol'
import { aciklamaliTurler, panelBilesenleri } from '~/turler'

// Bir etkinliğin akışı (Cevaplanıyor → Sonuçlar → Doğru cevap) ve canlı sonuçları
const props = defineProps<{
  etkinlik: OgretmenEtkinlik
  ozel?: OzelDurum | null
  cevrimici: number
  baslik: string
}>()
const emit = defineEmits<{ komut: [k: OgretmenKomutu] }>()

const tur = computed(() => props.etkinlik.sahne.tur)
const ozelSahne = computed(() => (tur.value === 'ozel' ? (props.etkinlik.sahne as SahneOf<'ozel'>) : null))
const konteyner = computed(() => (props.ozel?.ortak?.konteyner as { ad?: string; durum?: string; rps?: number; cpu?: number } | undefined) ?? null)
const asamalar = computed(() => {
  const a: { ad: 'cevap' | 'sonuc' | 'aciklama'; etiket: string; ipucu: string }[] = [
    { ad: 'cevap', etiket: 'Cevaplanıyor', ipucu: 'Öğrenciler cevap verir' },
    { ad: 'sonuc', etiket: 'Sonuçlar', ipucu: 'Sonuçlar projeksiyonda ve telefonlarda görünür' },
  ]
  if (aciklamaliTurler.includes(tur.value))
    a.push({ ad: 'aciklama', etiket: 'Doğru cevap', ipucu: 'Doğru cevap herkese açılır, cevaplar kapanır' })
  return a
})
const menu = ref(false)

function ayarla(alanlar: Partial<Extract<OgretmenKomutu, { ad: 'etkinlik' }>>) {
  emit('komut', { ad: 'etkinlik', id: props.etkinlik.id, ...alanlar })
  menu.value = false
}

function sifirla() {
  if (confirm('Bu etkinliğin tüm cevapları ve puanları silinsin mi?')) ayarla({ sifirla: true })
}
</script>

<template>
  <section class="kart etkinlik">
    <header>
      <strong class="baslik">{{ baslik }}</strong>
      <span v-if="tur !== 'ozel'" class="mono sayi" :title="`${etkinlik.katilan} kişi cevapladı`">
        {{ etkinlik.katilan }}<span class="soluk">/{{ cevrimici }}</span>
      </span>
      <span v-if="!etkinlik.acik" class="etiket">cevaplar kapalı</span>
      <div class="menu-kap">
        <button class="dugme dugme--kucuk dugme--hayalet" aria-label="Diğer" @click="menu = !menu">⋯</button>
        <div v-if="menu" class="menu kart">
          <button v-if="tur !== 'ozel'" @click="ayarla({ acik: !etkinlik.acik })">{{ etkinlik.acik ? 'Cevapları kapat' : 'Cevapları aç' }}</button>
          <button class="tehlike" @click="sifirla">Sıfırla (cevapları sil)</button>
        </div>
      </div>
    </header>

    <div v-if="tur !== 'ozel'" class="asamalar" role="group" aria-label="Aşama">
      <button
        v-for="(a, i) in asamalar"
        :key="a.ad"
        :class="{ secili: etkinlik.asama === a.ad }"
        :title="a.ipucu"
        @click="ayarla({ asama: a.ad })"
      >
        <span class="mono">{{ i + 1 }}</span> {{ a.etiket }}
      </button>
    </div>

    <div v-if="konteyner" class="konteyner-bar" :class="`durum--${konteyner.durum || 'kapali'}`">
      <div class="konteyner-ust">
        <span class="konteyner-etiket">
          🐳 Sandbox: <code>{{ konteyner.ad || ozelSahne?.ad }}</code>
        </span>
        <span class="konteyner-rozet">
          {{ konteyner.durum === 'acik' ? '● ÇALIŞIYOR (Erişim Açık)' : konteyner.durum === 'coktu' ? '⚠ ÇÖKTÜ (503)' : '○ KAPALI (Erişim Yok)' }}
        </span>
      </div>
      <div class="konteyner-dugmeler">
        <button
          class="dugme dugme--kucuk dugme--ana"
          :disabled="konteyner.durum === 'acik'"
          @click="emit('komut', { ad: 'ozelKomut', etkinlikId: etkinlik.id, komut: 'konteyner-ac' })"
        >
          ▶ Aç (Herkese Erişim Ver)
        </button>
        <button
          class="dugme dugme--kucuk"
          @click="emit('komut', { ad: 'ozelKomut', etkinlikId: etkinlik.id, komut: 'konteyner-restart' })"
        >
          ↻ Restart
        </button>
        <button
          class="dugme dugme--kucuk dugme--tehlike"
          :disabled="konteyner.durum === 'kapali'"
          @click="emit('komut', { ad: 'ozelKomut', etkinlikId: etkinlik.id, komut: 'konteyner-kapat' })"
        >
          ⏹ Kapat
        </button>
      </div>
    </div>

    <div v-if="ozelSahne?.panel?.length" class="ozel-dugmeler">
      <button
        v-for="d in ozelSahne.panel"
        :key="d.komut"
        class="dugme dugme--kucuk"
        @click="emit('komut', { ad: 'ozelKomut', etkinlikId: etkinlik.id, komut: d.komut, veri: d.veri })"
      >
        {{ d.ad }}
      </button>
    </div>

    <component :is="panelBilesenleri[tur]" v-if="panelBilesenleri[tur]" :sahne="etkinlik.sahne" :etkinlik="etkinlik" @komut="emit('komut', $event)" />

    <details v-if="ozel">
      <summary class="soluk">Ortak durum</summary>
      <pre>{{ JSON.stringify(ozel.ortak, null, 2) }}</pre>
    </details>
  </section>
</template>

<style scoped>
.etkinlik {
  display: grid;
  gap: 0.75rem;
  padding: 0.9rem;
}

header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
}

.baslik {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sayi {
  font-size: 1.1rem;
  color: var(--vurgu);
}

.menu-kap {
  position: relative;
}

.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 4px);
  z-index: 20;
  display: grid;
  min-width: 13rem;
  padding: 0.3rem;
}

.menu button {
  padding: 0.5rem 0.7rem;
  text-align: left;
  background: none;
  border: 0;
  border-radius: 6px;
}

.menu button:hover {
  background: var(--yuzey-2);
}

.menu .tehlike {
  color: var(--hata);
}

.asamalar {
  display: flex;
  border: 1px solid var(--cizgi);
  border-radius: 8px;
  overflow: hidden;
}

.asamalar button {
  flex: 1;
  padding: 0.55rem 0.5rem;
  font-weight: 600;
  background: var(--zemin);
  border: 0;
  border-right: 1px solid var(--cizgi);
  color: var(--soluk);
}

.asamalar button:last-child {
  border-right: 0;
}

.asamalar button.secili {
  background: var(--vurgu);
  color: var(--vurgu-uzeri);
}

.ozel-dugmeler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

.konteyner-bar {
  display: grid;
  gap: 0.5rem;
  padding: 0.65rem 0.75rem;
  border-radius: 8px;
  border: 1px solid var(--cizgi);
  background: var(--zemin);
}
.konteyner-bar.durum--acik {
  border-color: var(--vurgu);
  background: color-mix(in srgb, var(--vurgu) 8%, var(--zemin));
}
.konteyner-bar.durum--coktu {
  border-color: var(--hata);
  background: color-mix(in srgb, var(--hata) 10%, var(--zemin));
}
.konteyner-ust {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.82rem;
}
.konteyner-rozet {
  font-family: var(--mono);
  font-weight: 700;
  font-size: 0.78rem;
}
.durum--acik .konteyner-rozet {
  color: var(--vurgu);
}
.durum--coktu .konteyner-rozet {
  color: var(--hata);
}
.konteyner-dugmeler {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}

pre {
  max-height: 14rem;
  margin: 0.5rem 0 0;
  padding: 0.6rem;
  overflow: auto;
  font-size: 0.75rem;
  background: var(--zemin);
  border-radius: 6px;
}
</style>
