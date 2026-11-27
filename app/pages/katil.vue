<script setup lang="ts">
useHead({ title: 'Derse katıl' })

const route = useRoute()
const kod = ref(typeof route.query.kod === 'string' ? route.query.kod.replace(/\D/g, '').slice(0, 4) : '')
const ad = ref('')
const dersAd = ref<string | null>(null)
const hata = ref<string | null>(null)
const bekliyor = ref(false)
const adKutusu = ref<HTMLInputElement | null>(null)

// Kod tamamlanınca odayı kontrol et
watch(
  kod,
  async k => {
    dersAd.value = null
    hata.value = null
    if (k.length !== 4) return
    try {
      const r = await $fetch<{ dersAd: string; katilimKapali: boolean }>(`/api/oda/${k}`)
      dersAd.value = r.dersAd
      if (r.katilimKapali) hata.value = 'Bu odaya katılım şu an kapalı.'
      nextTick(() => adKutusu.value?.focus())
    } catch (e: any) {
      hata.value = e?.data?.message ?? 'Oda bulunamadı'
    }
  },
  { immediate: true },
)

onMounted(() => {
  const o = oturumOku()
  if (o?.ad) ad.value = o.ad
  // Aynı odaya zaten katıldıysa doğrudan dön
  if (o && o.kod === kod.value) navigateTo(`/oda/${o.kod}`, { replace: true })
})

async function katil() {
  bekliyor.value = true
  hata.value = null
  try {
    const r = await $fetch<OgrenciOturumu>('/api/katil', { method: 'POST', body: { kod: kod.value, ad: ad.value } })
    oturumYaz(r)
    bellekOturumu.deger = r
    await navigateTo(`/oda/${r.kod}`)
  } catch (e: any) {
    hata.value = e?.data?.message ?? 'Katılamadın, tekrar dene'
  } finally {
    bekliyor.value = false
  }
}
</script>

<template>
  <main class="katil">
    <NuxtLink to="/" class="geri soluk">← Ana sayfa</NuxtLink>
    <form class="kart form" @submit.prevent="katil">
      <h1>Derse katıl</h1>
      <label>
        <span>Oda kodu</span>
        <input
          v-model="kod"
          class="girdi kod mono"
          inputmode="numeric"
          autocomplete="off"
          maxlength="4"
          placeholder="0000"
          @input="kod = kod.replace(/\D/g, '')"
        >
      </label>
      <p v-if="dersAd" class="ders-adi">✓ {{ dersAd }}</p>
      <label>
        <span>Adın</span>
        <input ref="adKutusu" v-model="ad" class="girdi" maxlength="24" autocomplete="nickname" placeholder="Ekranda görünecek ad">
      </label>
      <p v-if="hata" class="hata-metni">{{ hata }}</p>
      <button class="dugme dugme--ana dugme--buyuk" :disabled="kod.length !== 4 || !ad.trim() || bekliyor || !dersAd">
        {{ bekliyor ? 'Katılınıyor…' : 'Katıl' }}
      </button>
    </form>
  </main>
</template>

<style scoped>
.katil {
  max-width: 26rem;
  min-height: 100dvh;
  margin: 0 auto;
  padding: 2rem 1rem;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 1rem;
}

.geri {
  text-decoration: none;
}

.form {
  display: grid;
  gap: 1rem;
  padding: 1.5rem;
}

h1 {
  margin: 0;
  font-size: 1.75rem;
}

label {
  display: grid;
  gap: 0.4rem;
}

label span {
  font-size: 0.9rem;
  color: var(--soluk);
}

.kod {
  font-size: 2rem;
  letter-spacing: 0.4em;
  text-align: center;
}

.ders-adi {
  margin: -0.25rem 0 0;
  color: var(--basari);
}

p {
  margin: 0;
}
</style>
