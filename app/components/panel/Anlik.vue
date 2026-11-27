<script setup lang="ts">
import type { Sahne } from '#shared/ders'

// Plansız içerik: o an yaz, "Sıradaki"ye al, sonra Yayınla ile gönder.
const props = defineProps<{ ozelSahneler: string[] }>()
const emit = defineEmits<{ hazirla: [sahne: Sahne, sahneyeDe: boolean] }>()

const turler = [
  ['soru-metni', 'Büyük yazı'],
  ['metin', 'Metin (Markdown)'],
  ['anket', 'Anket'],
  ['soru', 'Soru (doğru cevaplı)'],
  ['acik-uclu', 'Açık uçlu'],
  ['kelime-bulutu', 'Kelime bulutu'],
  ['bayrak', 'Bayrak (CTF)'],
  ['gorsel', 'Görsel'],
  ['video', 'Video'],
  ['iframe', 'Web sayfası'],
  ['ekrana-bak', 'Ekrana bak'],
  ['ozel', 'Özel sahne'],
] as const

const tur = ref<(typeof turler)[number][0]>('soru-metni')
const f = reactive({
  metin: '',
  baslik: '',
  soru: '',
  secenekler: '',
  coklu: false,
  dogru: 0,
  sure: 0,
  puan: 0,
  cevap: '',
  src: '',
  ad: props.ozelSahneler[0] ?? '',
})
const sahneyeDe = ref(false)

const secenekListesi = computed(() => f.secenekler.split('\n').map(s => s.trim()).filter(Boolean))

function sahneKur(): Sahne | null {
  const yok = (v: string) => v.trim() || undefined
  const sayi = (v: number) => (v > 0 ? v : undefined)
  switch (tur.value) {
    case 'soru-metni':
      return f.metin.trim() ? { tur: 'soru-metni', metin: f.metin.trim() } : null
    case 'metin':
      return f.metin.trim() ? { tur: 'metin', metin: f.metin, baslik: yok(f.baslik) } : null
    case 'anket':
      return { tur: 'anket', soru: f.soru.trim(), secenekler: secenekListesi.value, coklu: f.coklu || undefined }
    case 'soru':
      return {
        tur: 'soru',
        soru: f.soru.trim(),
        secenekler: secenekListesi.value,
        dogru: f.dogru,
        sure: sayi(f.sure),
        puan: sayi(f.puan),
      }
    case 'acik-uclu':
      return { tur: 'acik-uclu', soru: f.soru.trim() }
    case 'kelime-bulutu':
      return { tur: 'kelime-bulutu', soru: f.soru.trim() }
    case 'bayrak':
      return { tur: 'bayrak', soru: f.soru.trim(), cevap: f.cevap.trim(), puan: sayi(f.puan) }
    case 'gorsel':
      return { tur: 'gorsel', src: f.src.trim(), baslik: yok(f.baslik) }
    case 'video':
      return { tur: 'video', src: f.src.trim(), otomatik: true }
    case 'iframe':
      return { tur: 'iframe', src: f.src.trim() }
    case 'ekrana-bak':
      return { tur: 'ekrana-bak', metin: yok(f.metin) }
    case 'ozel':
      return f.ad ? { tur: 'ozel', ad: f.ad } : null
  }
}

function gonder() {
  const s = sahneKur()
  if (s) emit('hazirla', s, sahneyeDe.value)
}

const soruGerekli = computed(() => ['anket', 'soru', 'acik-uclu', 'kelime-bulutu', 'bayrak'].includes(tur.value))
const secenekGerekli = computed(() => ['anket', 'soru'].includes(tur.value))
const srcGerekli = computed(() => ['gorsel', 'video', 'iframe'].includes(tur.value))
const metinGerekli = computed(() => ['soru-metni', 'metin', 'ekrana-bak'].includes(tur.value))
</script>

<template>
  <form class="anlik" @submit.prevent="gonder">
    <select v-model="tur" class="girdi">
      <option v-for="[d, a] in turler" :key="d" :value="d" :disabled="d === 'ozel' && !ozelSahneler.length">{{ a }}</option>
    </select>

    <input v-if="['metin', 'gorsel'].includes(tur)" v-model="f.baslik" class="girdi" placeholder="Başlık (isteğe bağlı)">
    <textarea v-if="metinGerekli" v-model="f.metin" class="girdi" :placeholder="tur === 'metin' ? '**Markdown** yazabilirsin' : 'Yazı'" rows="3" />
    <textarea v-if="soruGerekli" v-model="f.soru" class="girdi" placeholder="Soru" rows="2" />
    <textarea v-if="secenekGerekli" v-model="f.secenekler" class="girdi" placeholder="Seçenekler (her satıra bir tane)" rows="4" />
    <label v-if="tur === 'anket'" class="satir"><input v-model="f.coklu" type="checkbox"> Birden çok seçilebilir</label>
    <div v-if="tur === 'soru'" class="satir">
      <label>Doğru
        <select v-model.number="f.dogru" class="girdi kucuk">
          <option v-for="(s, i) in secenekListesi" :key="i" :value="i">{{ harf(i) }}</option>
        </select>
      </label>
      <label>Süre (sn) <input v-model.number="f.sure" type="number" min="0" class="girdi kucuk"></label>
    </div>
    <input v-if="tur === 'bayrak'" v-model="f.cevap" class="girdi mono" placeholder="Doğru cevap (öğrenciye gitmez)">
    <label v-if="tur === 'soru' || tur === 'bayrak'" class="satir">Puan <input v-model.number="f.puan" type="number" min="0" class="girdi kucuk"></label>
    <input v-if="srcGerekli" v-model="f.src" class="girdi" placeholder="Adres ya da medya/dosya.png">
    <select v-if="tur === 'ozel'" v-model="f.ad" class="girdi">
      <option v-for="s in ozelSahneler" :key="s" :value="s">{{ s }}</option>
    </select>

    <label class="satir"><input v-model="sahneyeDe" type="checkbox"> Projeksiyonda da göster</label>
    <button class="dugme dugme--ana">Sıradakine al</button>
  </form>
</template>

<style scoped>
.anlik {
  display: grid;
  gap: 0.5rem;
}

.satir {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  font-size: 0.9rem;
}

.satir label {
  display: flex;
  align-items: center;
  gap: 0.4rem;
}

.kucuk {
  width: 5rem;
  min-height: 2.2rem;
  padding: 0.3rem 0.5rem;
}
</style>
