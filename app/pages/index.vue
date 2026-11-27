<script setup lang="ts">
const route = useRoute()
const oturum = ref<OgrenciOturumu | null>(null)

onMounted(() => {
  // Eski QR'lar /?kod=1234 ile gelebilir
  if (typeof route.query.kod === 'string') navigateTo({ path: '/katil', query: { kod: route.query.kod } }, { replace: true })
  oturum.value = oturumOku()
})
</script>

<template>
  <main class="giris">
    <header>
      <p class="ust mono">// ders</p>
      <h1>Canlı Ders Platformu</h1>
      <p class="soluk">Canlı, etkileşimli ders. Öğretmenin verdiği kodla katıl.</p>
    </header>

    <NuxtLink v-if="oturum" :to="`/oda/${oturum.kod}`" class="kart secim donus">
      <span class="ikon" aria-hidden="true">↩</span>
      <span>
        <strong>Derse dön</strong>
        <small class="soluk">Oda {{ oturum.kod }} · {{ oturum.ad }}</small>
      </span>
    </NuxtLink>

    <div class="secimler">
      <NuxtLink to="/katil" class="kart secim">
        <span class="ikon" aria-hidden="true">🎒</span>
        <span>
          <strong>Öğrenciyim</strong>
          <small class="soluk">Oda koduyla derse katıl</small>
        </span>
      </NuxtLink>
      <NuxtLink to="/ogretmen" class="kart secim">
        <span class="ikon" aria-hidden="true">📣</span>
        <span>
          <strong>Öğretmenim</strong>
          <small class="soluk">Oda aç, dersi yönet</small>
        </span>
      </NuxtLink>
    </div>
  </main>
</template>

<style scoped>
.giris {
  max-width: 44rem;
  min-height: 100dvh;
  margin: 0 auto;
  padding: 3rem 1rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2rem;
}

.ust {
  margin: 0 0 0.5rem;
  color: var(--vurgu);
}

h1 {
  margin: 0 0 0.75rem;
  font-size: clamp(2.2rem, 7vw, 3.5rem);
  line-height: 1.05;
  letter-spacing: -0.02em;
}

header p {
  margin: 0;
}

.secimler {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}

.secim {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.5rem;
  color: var(--metin);
  text-decoration: none;
  transition: border-color 0.15s, transform 0.15s;
}

.secim:hover {
  border-color: var(--vurgu);
  transform: translateY(-2px);
}

.secim strong {
  display: block;
  font-size: 1.25rem;
}

.ikon {
  font-size: 2rem;
}

.donus {
  border-color: var(--vurgu);
}
</style>
