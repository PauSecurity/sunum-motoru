<script setup lang="ts">
import type { OgrenciDurumu } from '#shared/protokol'

// Öğrenci ekranı: öğretmenin bu öğrenciye gösterdiği şey.
const route = useRoute()
const kod = String(route.params.kod)
const oturum = bellekOturumu.deger?.kod === kod ? bellekOturumu.deger : oturumOku()

if (!oturum || oturum.kod !== kod) {
  navigateTo({ path: '/katil', query: { kod } }, { replace: true })
}

const { durum, baglanti, hata, bitis, gonder } = useOda<OgrenciDurumu>(
  'ogrenci',
  kod,
  oturum ? { id: oturum.id, gizli: oturum.gizli } : undefined,
)

useHead(() => ({ title: durum.value ? durum.value.oda.dersAd : 'Ders' }))

// Ders bittiyse, atıldıysa ya da oturum geçersizse kayıtlı oturum silinir
watch(bitis, b => b && oturumSil())

// Meme'yi kapatınca aynı meme tekrar açılmasın
const kapatilanMeme = ref<number | null>(null)
const meme = computed(() => (durum.value?.meme && durum.value.meme.id !== kapatilanMeme.value ? durum.value.meme : null))

function cevapla(veri: unknown) {
  const id = durum.value?.yuz?.etkinlikId
  if (id) gonder({ t: 'cevap', etkinlikId: id, veri })
}

function yenidenKatil() {
  oturumSil()
  navigateTo({ path: '/katil', query: { kod } })
}
</script>

<template>
  <div class="oda">
    <header class="ust-bar">
      <span class="nokta" :class="{ 'nokta--acik': baglanti === 'acik', 'nokta--koptu': baglanti === 'koptu' }" />
      <strong class="ad">{{ durum?.ben.ad ?? oturum?.ad }}</strong>
      <span v-if="durum?.ben.grup" class="etiket">{{ durum.ben.grup }}</span>
      <span class="bosluk" />
      <span v-if="durum?.ben.puan != null" class="etiket mono">
        {{ durum.ben.puan }} puan<template v-if="durum.ben.sira"> · {{ durum.ben.sira }}.</template>
      </span>
    </header>

    <main class="icerik">
      <div v-if="bitis" class="mesaj">
        <template v-if="bitis.neden === 'kapandi'">
          <p class="buyuk">👋</p>
          <h2>Ders bitti</h2>
          <p class="soluk">Katıldığın için teşekkürler.</p>
          <NuxtLink to="/" class="dugme">Ana sayfa</NuxtLink>
        </template>
        <template v-else-if="bitis.neden === 'atildin'">
          <h2>Odadan çıkarıldın</h2>
          <NuxtLink to="/" class="dugme">Ana sayfa</NuxtLink>
        </template>
        <template v-else>
          <h2>Bağlanılamadı</h2>
          <p class="soluk">{{ bitis.mesaj }}</p>
          <button class="dugme dugme--ana" @click="yenidenKatil">Yeniden katıl</button>
        </template>
      </div>

      <div v-else-if="!durum" class="mesaj soluk">Bağlanıyor…</div>

      <div v-else-if="!durum.yuz" class="mesaj">
        <p class="buyuk" aria-hidden="true">👀</p>
        <h2>Ekrana bak</h2>
        <p class="soluk">{{ durum.oda.dersAd }}</p>
      </div>

      <OgrenciGoster v-else :key="durum.yuz.id" :yuz="durum.yuz" :durum="durum" @gonder="cevapla" />
    </main>

    <div v-if="baglanti === 'koptu' && !bitis" class="koptu">Bağlantı koptu, yeniden bağlanıyor…</div>
    <div v-if="hata" class="bildirim">{{ hata }}</div>
    <HaritaKatmani v-if="durum?.oda.haritaAcik" :ders-id="durum.oda.dersId" />
  </div>
</template>

<style scoped>
.oda {
  height: 100dvh;
  display: flex;
  flex-direction: column;
}

.ust-bar {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.6rem 1rem;
  padding-top: max(0.6rem, env(safe-area-inset-top));
  border-bottom: 1px solid var(--cizgi);
  background: var(--yuzey);
}

.ad {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.bosluk {
  flex: 1;
}

.icerik {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.mesaj {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 2rem 1rem;
  text-align: center;
}

.mesaj h2,
.mesaj p {
  margin: 0;
}

.buyuk {
  font-size: 3.5rem;
}

.koptu {
  padding: 0.5rem;
  text-align: center;
  background: #3a2a10;
  color: var(--uyari);
  font-size: 0.9rem;
}
</style>
