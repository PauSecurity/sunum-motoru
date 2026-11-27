<script setup lang="ts">
// Tek bir adımı düzenler: "sahne" (projeksiyon) ve "ogrenci" (telefon) yüzleri + not + id + pasif.
// adim nesnesi reaktiftir, yerinde değiştirilir.
const props = defineProps<{
  adim: Record<string, any>
  no: number
  ozelSahneler: string[]
  bolumAdlari?: string[]
  bolumIndex?: number
  ilk: boolean
  son: boolean
}>()
const emit = defineEmits<{ yukari: []; asagi: []; sil: []; kopyala: []; ekleAlt: []; bolumeTasi: [hedefBi: number] }>()

const acik = ref(false)

const TUR_AD: Record<string, string> = {
  kapak: 'Kapak', baslik: 'Başlık', bolum: 'Bölüm', 'soru-metni': 'Metin', liste: 'Kavram/Liste',
  akis: 'Anlatım Akışı', kartlar: 'Vaka/Analiz Kartları',
  metin: 'Metin', bolumler: 'Yol haritası', gorsel: 'Görsel', video: 'Video', iframe: 'iframe',
  'ekrana-bak': 'Ekrana bak', siralama: 'Puan tablosu', anket: 'Anket', soru: 'Soru',
  'acik-uclu': 'Açık uçlu', 'kelime-bulutu': 'Kelime bulutu', bayrak: 'Bayrak', isaretle: 'İşaretle',
  ozel: 'Özel',
}
function yuzOzet(s: any): string {
  if (!s) return ''
  const baslik = s.baslik || s.soru || s.metin || s.ad || ''
  const kisa = String(baslik).replace(/\n/g, ' ').slice(0, 42)
  return (TUR_AD[s.tur] ?? s.tur) + (kisa ? ' · ' + kisa : '')
}
const ozet = computed(() => {
  const parcalar = [yuzOzet(props.adim.sahne), yuzOzet(props.adim.ogrenci)].filter(Boolean)
  // İki yüz aynı özü gösteriyorsa bir kez yaz
  return [...new Set(parcalar)].join('  +  ') || 'boş adım'
})

function yuzEkle(hangi: 'sahne' | 'ogrenci') {
  props.adim[hangi] =
    hangi === 'ogrenci'
      ? { tur: 'anket', soru: 'Soru?', secenekler: ['A', 'B'] }
      : { tur: 'kapak', baslik: 'Başlık' }
  acik.value = true
}
function yuzSil(hangi: 'sahne' | 'ogrenci') {
  if (!props.adim.sahne || !props.adim.ogrenci) return // en az bir yüz kalmalı
  delete props.adim[hangi]
}
function pasifDegis() {
  if (props.adim.pasif) delete props.adim.pasif
  else props.adim.pasif = true
}

// Boş bırakılan isteğe bağlı alanları nesneden sil (boş string şema doğrulamasını bozmasın)
const adimId = computed({
  get: () => props.adim.id ?? '',
  set: (v: string) => {
    const t = v.trim()
    if (t) props.adim.id = t
    else delete props.adim.id
  },
})
const adimNot = computed({
  get: () => props.adim.not ?? '',
  set: (v: string) => {
    if (v.trim()) props.adim.not = v
    else delete props.adim.not
  },
})
</script>

<template>
  <div class="adim" :class="{ pasif: adim.pasif }">
    <div class="bas">
      <button type="button" class="ac" :title="acik ? 'Kapat' : 'Aç'" @click="acik = !acik">
        <span class="ok" :class="{ donuk: acik }">▸</span>
        <span class="no">{{ no }}</span>
        <span class="ozet">{{ ozet }}</span>
      </button>
      <div class="kontrol">
        <span v-if="adim.pasif" class="etiket gizli-et">gizli</span>
        <button type="button" class="dugme dugme--kucuk dugme--hayalet" :title="adim.pasif ? 'Göster' : 'Gizle (derste atlanır)'" @click="pasifDegis">
          {{ adim.pasif ? '🙈' : '👁' }}
        </button>
        <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Yukarı" :disabled="ilk" @click="emit('yukari')">↑</button>
        <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Aşağı" :disabled="son" @click="emit('asagi')">↓</button>
        <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Altına yeni adım ekle" @click="emit('ekleAlt')">＋</button>
        <button type="button" class="dugme dugme--kucuk dugme--hayalet" title="Kopyala" @click="emit('kopyala')">⧉</button>
        <button type="button" class="dugme dugme--kucuk dugme--tehlike" title="Sil" @click="emit('sil')">🗑</button>
      </div>
    </div>

    <div v-if="acik" class="govde">
      <!-- Projeksiyon yüzü -->
      <section class="yuz">
        <header>
          <span class="yuz-ad">🖥 Sahne (projeksiyon)</span>
          <button v-if="adim.sahne" type="button" class="dugme dugme--kucuk dugme--hayalet" :disabled="!adim.ogrenci" title="Bu yüzü kaldır" @click="yuzSil('sahne')">Kaldır</button>
        </header>
        <DuzenSahne v-if="adim.sahne" :sahne="adim.sahne" :ozel-sahneler="ozelSahneler" />
        <button v-else type="button" class="dugme dugme--kucuk" @click="yuzEkle('sahne')">+ Sahne yüzü ekle</button>
      </section>

      <!-- Öğrenci yüzü -->
      <section class="yuz">
        <header>
          <span class="yuz-ad">📱 Öğrenci (telefon)</span>
          <button v-if="adim.ogrenci" type="button" class="dugme dugme--kucuk dugme--hayalet" :disabled="!adim.sahne" title="Bu yüzü kaldır" @click="yuzSil('ogrenci')">Kaldır</button>
        </header>
        <DuzenSahne v-if="adim.ogrenci" :sahne="adim.ogrenci" :ozel-sahneler="ozelSahneler" />
        <button v-else type="button" class="dugme dugme--kucuk" @click="yuzEkle('ogrenci')">+ Öğrenci yüzü ekle</button>
        <p class="ipucu">Boşsa düzene göre ayna ya da "Ekrana bak" gösterilir.</p>
      </section>

      <!-- Not + id -->
      <label class="not-alan">Öğretmen notu (sadece panelde görünür)
        <textarea v-model="adimNot" class="girdi" rows="2" placeholder="Konuşma notu…" /></label>
      <label class="id-alan">Sabit kimlik (isteğe bağlı; sonuç dosyasında görünür)
        <input v-model="adimId" class="girdi" placeholder="örn. wifi-sorusu"></label>
      <label v-if="bolumAdlari && bolumAdlari.length > 1" class="id-alan">Başka bölüme taşı
        <select class="girdi" :value="bolumIndex" @change="emit('bolumeTasi', Number(($event.target as HTMLSelectElement).value))">
          <option v-for="(bAd, idx) in bolumAdlari" :key="idx" :value="idx">{{ idx + 1 }}. {{ bAd }}</option>
        </select>
      </label>
    </div>
  </div>
</template>

<style scoped>
.adim {
  border: 1px solid var(--cizgi);
  border-radius: 10px;
  background: var(--yuzey);
}
.adim.pasif > .bas {
  opacity: 0.55;
}
.bas {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.5rem 0.4rem 0.3rem;
}
.ac {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  background: none;
  border: 0;
  padding: 0.3rem;
  text-align: left;
  min-width: 0;
}
.ok {
  transition: transform 0.15s;
  color: var(--soluk);
}
.ok.donuk {
  transform: rotate(90deg);
}
.no {
  font-variant-numeric: tabular-nums;
  color: var(--vurgu);
  font-weight: 700;
  min-width: 1.5rem;
}
.ozet {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
}
.kontrol {
  display: flex;
  gap: 0.25rem;
  align-items: center;
  flex: none;
}
.gizli-et {
  font-size: 0.7rem;
}
.govde {
  display: grid;
  gap: 1rem;
  padding: 0.5rem 0.75rem 0.9rem;
  border-top: 1px solid var(--cizgi);
}
.yuz {
  display: grid;
  gap: 0.5rem;
}
.yuz header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.yuz-ad {
  font-size: 0.85rem;
  font-weight: 600;
  color: var(--soluk);
}
.not-alan,
.id-alan {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--soluk);
}
.ipucu {
  font-size: 0.78rem;
  color: var(--soluk);
  margin: 0;
}
@media (max-width: 540px) {
  .ozet {
    font-size: 0.85rem;
  }
  .kontrol .dugme {
    padding: 0.25rem 0.4rem;
  }
}
</style>
