<script setup lang="ts">
import type { SahneDurumu } from '#shared/protokol'

// Projeksiyon penceresi (ikinci ekran ya da ayrı bilgisayar). Sadece çıktı; H tuşu kısayolları gösterir.
const route = useRoute()
const kod = String(route.params.kod)
const { durum, baglanti, hata, bitis, komut } = useOda<SahneDurumu>('sahne', kod)

useHead(() => ({ title: durum.value ? `Sahne · ${durum.value.oda.dersAd}` : 'Sahne' }))
</script>

<template>
  <div class="sahne-sayfa">
    <div v-if="bitis" class="ortala">
      <h2>{{ bitis.neden === 'kapandi' ? 'Ders bitti' : bitis.mesaj }}</h2>
      <NuxtLink to="/ogretmen" class="dugme">Öğretmen sayfası</NuxtLink>
    </div>
    <div v-else-if="!durum" class="ortala soluk">Bağlanıyor…</div>
    <SahneEkrani
      v-else
      :yuz="durum.yuz"
      :etkinlik="durum.etkinlik"
      :ozel="durum.ozel"
      :siralama="durum.siralama"
      :oda="durum.oda"
      :qr="durum.qr"
      :meme="durum.meme"
      :ogrenci-sayisi="durum.ogrenciSayisi"
      :adim-no="durum.adimNo"
      :adim-sayisi="durum.adimSayisi"
      :koptu="baglanti === 'koptu'"
      @komut="komut"
    />
    <div v-if="hata" class="bildirim">{{ hata }}</div>
  </div>
</template>

<style scoped>
.ortala {
  height: 100dvh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}
</style>
