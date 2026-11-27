<script setup lang="ts">
import type { EtkinlikGorunumu, OdaBilgisi, OgrenciEtkinlik, OzelDurum, SiraSatiri, Yuz } from '#shared/protokol'

// Bir "monitör": solda projeksiyon, sağda öğrenci telefonu. CANLI ve SIRADAKİ için aynı bileşen.
defineProps<{
  baslik: string
  canli?: boolean
  oda: OdaBilgisi
  // null: projeksiyon değişmeyecek
  sahne: { yuz: Yuz; etkinlik?: EtkinlikGorunumu | null; ozel?: OzelDurum | null; siralama?: SiraSatiri[] | null } | null
  ogrenci: { yuz: Yuz | null; etkinlik?: OgrenciEtkinlik | null; ozel?: OzelDurum | null; kilit?: boolean }
  ogrenciNotu?: string
}>()
</script>

<template>
  <section class="monitor" :class="{ canli }">
    <header>
      <span class="isim">{{ baslik }}</span>
      <slot name="baslik" />
    </header>
    <div class="ekranlar">
      <figure class="projeksiyon">
        <div class="kutu">
          <SahneGoster
            v-if="sahne"
            :yuz="sahne.yuz"
            :etkinlik="sahne.etkinlik ?? null"
            :ozel="sahne.ozel ?? null"
            :siralama="sahne.siralama ?? null"
            :bolumler="oda.bolumler"
            rol="ogretmen"
            onizleme
          />
          <p v-else class="degismez soluk">Projeksiyon değişmez</p>
        </div>
        <figcaption>Projeksiyon</figcaption>
      </figure>
      <figure class="telefon">
        <CihazOnizleme
          :yuz="ogrenci.yuz"
          :oda="oda"
          :etkinlik="ogrenci.etkinlik"
          :ozel="ogrenci.ozel"
          :kilit="ogrenci.kilit"
        />
        <figcaption>{{ ogrenciNotu ?? 'Öğrenciler' }}</figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.monitor {
  display: grid;
  /* Tek sütunu açıkça tanımla; örtük auto sütun geniş içerikte taşıyordu */
  grid-template-columns: minmax(0, 1fr);
  gap: 0.5rem;
  padding: 0.6rem;
  border: 2px solid var(--cizgi);
  border-radius: var(--yaricap);
  background: var(--yuzey);
  min-width: 0;
}

.monitor.canli {
  border-color: color-mix(in srgb, var(--hata) 70%, var(--cizgi));
}

header {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  min-height: 1.75rem;
  /* Uzun başlık etiketi (…-etiket) kısalabilsin, satırı genişletmesin */
  min-width: 0;
}

.isim {
  font-size: 0.8rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  color: var(--vurgu);
}

.canli .isim {
  color: var(--hata);
}

.canli .isim::before {
  content: '●';
  margin-right: 0.35rem;
  animation: yanip 1.6s infinite;
}

@keyframes yanip {
  50% { opacity: 0.3; }
}

.ekranlar {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 6.5rem;
  gap: 0.6rem;
  align-items: start;
  min-width: 0;
}

figure {
  margin: 0;
  display: grid;
  gap: 0.3rem;
  /* Projeksiyon yüzü min-content'e kilitlenip taşmasın */
  min-width: 0;
}

figcaption {
  font-size: 0.7rem;
  color: var(--soluk);
  text-align: center;
}

.kutu {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border: 1px solid var(--cizgi);
  border-radius: 8px;
  pointer-events: none;
}

.monitor.canli .kutu {
  pointer-events: auto;
}

.degismez {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  font-size: 0.85rem;
  background: repeating-linear-gradient(45deg, var(--zemin) 0 10px, var(--yuzey) 10px 20px);
}
</style>
