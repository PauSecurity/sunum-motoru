<script setup lang="ts">
// Tek bir sahne yüzünü (projeksiyon ya da öğrenci) düzenler. "sahne" nesnesi reaktiftir;
// burada yerinde değiştirilir (editör tasarımı gereği). Sık türler form, diğerleri YAML kutusu.
import { parse, stringify } from 'yaml'

const props = defineProps<{ sahne: Record<string, any>; ozelSahneler: string[] }>()

// Form alanı olan türler; isaretle dışındaki tüm türler doğrudan formla düzenlenebilir.
const FORMLU = new Set([
  'kapak', 'baslik', 'liste', 'soru-metni', 'bolum', 'bolumler', 'metin',
  'gorsel', 'video', 'iframe', 'ekrana-bak', 'siralama',
  'anket', 'soru', 'acik-uclu', 'kelime-bulutu', 'bayrak', 'ozel',
])

const sunumTurleri: [string, string][] = [
  ['kapak', 'Kapak (büyük başlık)'],
  ['baslik', 'Başlık'],
  ['bolum', 'Bölüm kapağı'],
  ['soru-metni', 'Büyük metin'],
  ['liste', 'Kavram / Terim Listesi (açılır)'],
  ['akis', 'Anlatım / Senaryo Akışı (adım adım)'],
  ['kartlar', 'Saldırı-Savunma / Vaka Kartları'],
  ['metin', 'Metin (markdown)'],
  ['bolumler', 'Yol haritası (bölümler)'],
  ['gorsel', 'Görsel'],
  ['video', 'Video'],
  ['iframe', 'Web sayfası (iframe)'],
  ['ekrana-bak', 'Ekrana bak'],
  ['siralama', 'Puan tablosu'],
]
const etkilesimTurleri: [string, string][] = [
  ['anket', 'Anket'],
  ['soru', 'Soru (doğru cevaplı)'],
  ['acik-uclu', 'Açık uçlu'],
  ['kelime-bulutu', 'Kelime bulutu'],
  ['bayrak', 'Bayrak (CTF)'],
  ['isaretle', 'Görselde işaretle'],
  ['ozel', 'Özel sahne (HTML/JS)'],
]

// Yeni tür seçilince o türün en küçük geçerli hali.
function varsayilan(tur: string): Record<string, any> {
  switch (tur) {
    case 'kapak': return { tur, baslik: 'Başlık' }
    case 'baslik': return { tur, baslik: 'Başlık' }
    case 'bolum': return { tur, baslik: 'Bölüm' }
    case 'soru-metni': return { tur, metin: 'Metin' }
    case 'liste': return { tur, baslik: 'Liste', maddeler: ['Madde'] }
    case 'akis': return { tur, baslik: 'Anlatım Akışı', ozet: 'Senaryo özeti…', adimlar: [{ baslik: '1. Adım', metin: 'Açıklama…' }] }
    case 'kartlar': return { tur, baslik: 'Saldırı & Savunma Analizi', kartlar: [{ etiket: 'SALDIRI', baslik: 'Saldırı Hamlesi', metin: 'Açıklama…', renk: 'saldiri' }] }
    case 'metin': return { tur, metin: 'Metin' }
    case 'bolumler': return { tur, baslik: 'Yol haritası' }
    case 'gorsel': return { tur, src: 'medya/resim.png' }
    case 'video': return { tur, src: 'medya/video.mp4' }
    case 'iframe': return { tur, src: 'https://' }
    case 'ekrana-bak': return { tur }
    case 'siralama': return { tur, baslik: 'Sıralama' }
    case 'anket': return { tur, soru: 'Soru?', secenekler: ['A', 'B'] }
    case 'soru': return { tur, soru: 'Soru?', secenekler: ['A', 'B'], dogru: 0, sure: 25, puan: 100 }
    case 'acik-uclu': return { tur, soru: 'Soru?' }
    case 'kelime-bulutu': return { tur, soru: 'Soru?' }
    case 'bayrak': return { tur, soru: 'Soru?', cevap: 'cevap', puan: 50 }
    case 'isaretle': return { tur, gorsel: 'medya/resim.png', soru: 'İşaretle', bolgeler: [{ x: 10, y: 10, gen: 20, yuk: 10 }] }
    case 'ozel': return { tur, ad: props.ozelSahneler[0] ?? 'oyunum' }
    default: return { tur }
  }
}

function tipeAl(e: Event) {
  const yeniTur = (e.target as HTMLSelectElement).value
  const yeni = varsayilan(yeniTur)
  for (const k of Object.keys(props.sahne)) delete props.sahne[k]
  Object.assign(props.sahne, yeni)
  yamlSenkron()
}

const formlu = computed(() => FORMLU.has(props.sahne.tur))
const gelismis = ref(false)
const yamlGoster = computed(() => gelismis.value || !formlu.value)

// --- Sayı alanları: boş = alanı kaldır ---
function sayiBagi(key: string) {
  return computed({
    get: () => (props.sahne[key] ?? '') as number | string,
    set: (v: any) => {
      if (v === '' || v === null || Number.isNaN(Number(v))) delete props.sahne[key]
      else props.sahne[key] = Number(v)
    },
  })
}
const sure = sayiBagi('sure')
const puan = sayiBagi('puan')
const sira = sayiBagi('sira')
const uzunluk = sayiBagi('uzunluk')
const enFazla = sayiBagi('enFazla')
const adet = sayiBagi('adet')

// --- Liste / seçenek dizileri ---
function diziEkle(key: string, deger = '') {
  if (!Array.isArray(props.sahne[key])) props.sahne[key] = []
  props.sahne[key].push(deger)
}
function diziSil(key: string, i: number) {
  props.sahne[key].splice(i, 1)
}

// --- Liste maddesi: düz metin ya da { baslik, metin } (tıklanınca açılan açıklama) ---
function maddeBaslik(i: number): string {
  const m = props.sahne.maddeler[i]
  return typeof m === 'string' ? m : (m?.baslik ?? '')
}
function maddeBaslikYaz(i: number, v: string) {
  const m = props.sahne.maddeler[i]
  if (typeof m === 'string') props.sahne.maddeler[i] = v
  else if (m) m.baslik = v
}
function maddeDetayVar(i: number): boolean {
  return typeof props.sahne.maddeler[i] === 'object' && props.sahne.maddeler[i] !== null
}
function maddeMetin(i: number): string {
  const m = props.sahne.maddeler[i]
  return maddeDetayVar(i) ? (m.metin ?? '') : ''
}
function maddeMetinYaz(i: number, v: string) {
  const m = props.sahne.maddeler[i]
  if (maddeDetayVar(i)) m.metin = v
}
function detayEkle(i: number) {
  const m = props.sahne.maddeler[i]
  if (typeof m === 'string') props.sahne.maddeler[i] = { baslik: m, metin: '' }
}
function detaySil(i: number) {
  const m = props.sahne.maddeler[i]
  if (maddeDetayVar(i)) props.sahne.maddeler[i] = m.baslik ?? ''
}

// --- Bayrak cevabı: satır başına bir kabul; tek satır = metin ---
const cevapMetin = computed({
  get: () => (Array.isArray(props.sahne.cevap) ? props.sahne.cevap.join('\n') : props.sahne.cevap ?? ''),
  set: (v: string) => {
    const satir = v.split('\n').map(s => s.trim()).filter(Boolean)
    props.sahne.cevap = satir.length > 1 ? satir : satir[0] ?? ''
  },
})

// --- "coklu"/"buyukKucuk" onay kutuları ---
function boolBagi(key: string) {
  return computed({
    get: () => !!props.sahne[key],
    set: (v: boolean) => { if (v) props.sahne[key] = true; else delete props.sahne[key] },
  })
}
const coklu = boolBagi('coklu')
function dogruCokluDegistir(i: number) {
  const d: number[] = Array.isArray(props.sahne.dogru)
    ? [...props.sahne.dogru]
    : typeof props.sahne.dogru === 'number'
      ? [props.sahne.dogru]
      : []
  props.sahne.dogru = d.includes(i) ? d.filter(x => x !== i) : [...d, i].sort((a, b) => a - b)
}
function cokluDegisti() {
  if (props.sahne.tur === 'soru') {
    if (coklu.value) {
      if (typeof props.sahne.dogru === 'number') props.sahne.dogru = [props.sahne.dogru]
    } else {
      if (Array.isArray(props.sahne.dogru)) props.sahne.dogru = props.sahne.dogru[0] ?? 0
    }
  }
}
const buyukKucuk = boolBagi('buyukKucuk')
const otomatik = boolBagi('otomatik')
const sessiz = boolBagi('sessiz')
const dongu = boolBagi('dongu')

// --- YAML kutusu (sık olmayan türler + gelişmiş) ---
const yamlMetin = ref('')
const yamlHata = ref('')
function duz(o: any) { return JSON.parse(JSON.stringify(o)) }
function yamlSenkron() { yamlMetin.value = stringify(duz(props.sahne), { lineWidth: 0 }).trimEnd() }
function yamlUygula() {
  let yeni: any
  try {
    yeni = parse(yamlMetin.value)
  } catch (e: any) {
    yamlHata.value = 'YAML hatası: ' + e.message
    return
  }
  if (!yeni || typeof yeni !== 'object' || Array.isArray(yeni) || !yeni.tur) {
    yamlHata.value = 'En az "tur" alanı olan bir nesne olmalı'
    return
  }
  yamlHata.value = ''
  for (const k of Object.keys(props.sahne)) delete props.sahne[k]
  Object.assign(props.sahne, yeni)
}
watch(yamlGoster, g => { if (g) yamlSenkron() }, { immediate: true })
</script>

<template>
  <div class="sahne-d">
    <div class="ust">
      <select class="girdi tur-sec" :value="sahne.tur" @change="tipeAl">
        <optgroup label="Sunum">
          <option v-for="[t, ad] in sunumTurleri" :key="t" :value="t">{{ ad }}</option>
        </optgroup>
        <optgroup label="Etkileşim">
          <option v-for="[t, ad] in etkilesimTurleri" :key="t" :value="t">{{ ad }}</option>
        </optgroup>
      </select>
      <button v-if="formlu" type="button" class="dugme dugme--kucuk dugme--hayalet" @click="gelismis = !gelismis">
        {{ gelismis ? '← Form' : '⚙ YAML' }}
      </button>
    </div>

    <!-- FORM -->
    <div v-if="!yamlGoster" class="alanlar">
      <template v-if="sahne.tur === 'kapak' || sahne.tur === 'baslik'">
        <label>Başlık<input v-model="sahne.baslik" class="girdi"></label>
        <label>Alt satır (isteğe bağlı)<input v-model="sahne.alt" class="girdi" placeholder="boş bırakılabilir"></label>
      </template>

      <template v-else-if="sahne.tur === 'bolum'">
        <label>Başlık<input v-model="sahne.baslik" class="girdi"></label>
        <label>Sıra no (isteğe bağlı)<input v-model="sira" type="number" class="girdi" placeholder="1, 2, 3…"></label>
      </template>

      <template v-else-if="sahne.tur === 'soru-metni'">
        <label>Büyük metin (satır satır)<textarea v-model="sahne.metin" class="girdi" rows="2" /></label>
      </template>

      <template v-else-if="sahne.tur === 'metin'">
        <label>Başlık (isteğe bağlı)<input v-model="sahne.baslik" class="girdi"></label>
        <label>Metin (markdown: **kalın**, `kod`, ![](medya/a.png))<textarea v-model="sahne.metin" class="girdi" rows="4" /></label>
      </template>

      <template v-else-if="sahne.tur === 'liste'">
        <label>Başlık<input v-model="sahne.baslik" class="girdi"></label>
        <div class="dizi">
          <span class="etiketcik">Maddeler — açıklama eklersen madde tıklanınca altında açılır</span>
          <div v-for="(_, i) in (sahne.maddeler as any[])" :key="i" class="madde-kutu">
            <div class="dizi-satir">
              <input :value="maddeBaslik(i)" class="girdi" placeholder="Madde başlığı" @input="maddeBaslikYaz(i, ($event.target as HTMLInputElement).value)">
              <button type="button" class="dugme dugme--kucuk dugme--hayalet" :title="maddeDetayVar(i) ? 'Açıklamayı kaldır' : 'Açıklama ekle'" @click="maddeDetayVar(i) ? detaySil(i) : detayEkle(i)">
                {{ maddeDetayVar(i) ? '▾' : '＋açıklama' }}
              </button>
              <button type="button" class="dugme dugme--kucuk dugme--tehlike" title="Maddeyi sil" @click="diziSil('maddeler', i)">✕</button>
            </div>
            <textarea v-if="maddeDetayVar(i)" :value="maddeMetin(i)" class="girdi madde-detay" rows="2" placeholder="Tıklanınca açılacak açıklama…" @input="maddeMetinYaz(i, ($event.target as HTMLTextAreaElement).value)" />
          </div>
          <button type="button" class="dugme dugme--kucuk" @click="diziEkle('maddeler')">+ Madde</button>
        </div>
      </template>

      <template v-else-if="sahne.tur === 'anket' || sahne.tur === 'soru'">
        <label>Soru<input v-model="sahne.soru" class="girdi"></label>
        <div class="dizi">
          <span class="etiketcik">Seçenekler{{ sahne.tur === 'soru' ? (coklu ? ' (soldaki onay kutuları doğru olanları seçer)' : ' (soldaki ● doğru olanı seçer)') : '' }}</span>
          <div v-for="(_, i) in (sahne.secenekler as any[])" :key="i" class="dizi-satir">
            <template v-if="sahne.tur === 'soru'">
              <input
                v-if="coklu"
                type="checkbox"
                :checked="Array.isArray(sahne.dogru) ? sahne.dogru.includes(i) : sahne.dogru === i"
                title="Doğru cevap"
                @change="dogruCokluDegistir(i)"
              >
              <input
                v-else
                type="radio"
                :checked="sahne.dogru === i"
                title="Doğru cevap"
                @change="sahne.dogru = i"
              >
            </template>
            <input v-model="sahne.secenekler[i]" class="girdi">
            <button type="button" class="dugme dugme--kucuk dugme--tehlike" title="Sil" @click="diziSil('secenekler', i)">✕</button>
          </div>
          <button type="button" class="dugme dugme--kucuk" @click="diziEkle('secenekler')">+ Seçenek</button>
        </div>
        <label v-if="sahne.tur === 'anket' || sahne.tur === 'soru'" class="onay">
          <input v-model="coklu" type="checkbox" @change="cokluDegisti"> Birden çok seçilebilir (çoktan seçmeli)
        </label>
        <div v-if="sahne.tur === 'soru'" class="ikili">
          <label>Süre (sn, boş = süresiz)<input v-model="sure" type="number" class="girdi"></label>
          <label>Puan<input v-model="puan" type="number" class="girdi"></label>
        </div>
      </template>

      <template v-else-if="sahne.tur === 'acik-uclu'">
        <label>Soru<input v-model="sahne.soru" class="girdi"></label>
        <label>En fazla karakter (isteğe bağlı)<input v-model="uzunluk" type="number" class="girdi" placeholder="280"></label>
      </template>

      <template v-else-if="sahne.tur === 'kelime-bulutu'">
        <label>Soru<input v-model="sahne.soru" class="girdi"></label>
        <label>Kişi başı en fazla kelime (1-10)<input v-model="enFazla" type="number" class="girdi" placeholder="3"></label>
      </template>

      <template v-else-if="sahne.tur === 'bayrak'">
        <label>Soru<input v-model="sahne.soru" class="girdi"></label>
        <label>Cevap (birden çok kabul için satır satır)<textarea v-model="cevapMetin" class="girdi" rows="2" /></label>
        <div class="ikili">
          <label>İpucu (isteğe bağlı)<input v-model="sahne.ipucu" class="girdi"></label>
          <label>Biçim (örn. flag{'{'}...{'}'})<input v-model="sahne.bicim" class="girdi"></label>
        </div>
        <div class="ikili">
          <label>Puan<input v-model="puan" type="number" class="girdi"></label>
          <label class="onay"><input v-model="buyukKucuk" type="checkbox"> Harf büyüklüğü önemli</label>
        </div>
      </template>

      <template v-else-if="sahne.tur === 'bolumler'">
        <label>Başlık (isteğe bağlı)<input v-model="sahne.baslik" class="girdi" placeholder="Yol haritası"></label>
      </template>

      <template v-else-if="sahne.tur === 'gorsel'">
        <label>Görsel yolu veya URL<input v-model="sahne.src" class="girdi" placeholder="medya/resim.png"></label>
        <label>Başlık (isteğe bağlı)<input v-model="sahne.baslik" class="girdi"></label>
      </template>

      <template v-else-if="sahne.tur === 'video'">
        <label>Video yolu veya URL<input v-model="sahne.src" class="girdi" placeholder="medya/video.mp4"></label>
        <label>Başlık (isteğe bağlı)<input v-model="sahne.baslik" class="girdi"></label>
        <div class="ikili">
          <label class="onay"><input v-model="otomatik" type="checkbox"> Otomatik oynat</label>
          <label class="onay"><input v-model="sessiz" type="checkbox"> Sessiz başlat</label>
          <label class="onay"><input v-model="dongu" type="checkbox"> Döngüde oynat</label>
        </div>
      </template>

      <template v-else-if="sahne.tur === 'iframe'">
        <label>Web sayfası adresi (URL)<input v-model="sahne.src" class="girdi" placeholder="https://…"></label>
      </template>

      <template v-else-if="sahne.tur === 'ekrana-bak'">
        <label>Ekranda görünecek metin (isteğe bağlı)<input v-model="sahne.metin" class="girdi" placeholder="Ekrana bak"></label>
      </template>

      <template v-else-if="sahne.tur === 'siralama'">
        <div class="ikili">
          <label>Başlık<input v-model="sahne.baslik" class="girdi" placeholder="Sıralama"></label>
          <label>Gösterilecek kişi sayısı<input v-model="adet" type="number" class="girdi" placeholder="10"></label>
        </div>
      </template>

      <template v-else-if="sahne.tur === 'ozel'">
        <div class="ikili">
          <label>Özel sahne / etkinlik seç
            <select v-if="ozelSahneler.length" v-model="sahne.ad" class="girdi">
              <option v-for="ad in ozelSahneler" :key="ad" :value="ad">{{ ad }}</option>
            </select>
            <input v-else v-model="sahne.ad" class="girdi" placeholder="oyunum">
          </label>
          <label>Maksimum puan (isteğe bağlı)<input v-model="puan" type="number" class="girdi" placeholder="sunucu.mjs yönetir"></label>
        </div>
        <p class="ipucu">Özel ayar veya panel düğmelerini değiştirmek için sağ üstteki <b>⚙ YAML</b> düğmesini kullanabilirsin.</p>
      </template>
    </div>

    <!-- YAML -->
    <div v-else class="yaml-kutu">
      <p class="ipucu">
        Bu tür için gelişmiş düzenleme. Alanları YAML olarak yaz; <b>Uygula</b>'ya bas. Biçim: <code>dersler/README.md</code>.
      </p>
      <textarea v-model="yamlMetin" class="girdi mono" rows="8" spellcheck="false" @blur="yamlUygula" />
      <div class="yaml-alt">
        <button type="button" class="dugme dugme--kucuk" @click="yamlUygula">Uygula</button>
        <span v-if="yamlHata" class="hata-metni">{{ yamlHata }}</span>
        <span v-else class="ipucu">Alandan çıkınca otomatik uygulanır.</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.sahne-d {
  display: grid;
  gap: 0.6rem;
}
.ust {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}
.tur-sec {
  max-width: 18rem;
}
.alanlar {
  display: grid;
  gap: 0.6rem;
}
label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--soluk);
}
label.onay {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--metin);
}
label.onay input {
  width: auto;
  min-height: 0;
}
.ikili {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.6rem;
}
.dizi {
  display: grid;
  gap: 0.4rem;
}
.etiketcik {
  font-size: 0.85rem;
  color: var(--soluk);
}
.dizi-satir {
  display: flex;
  gap: 0.4rem;
  align-items: center;
}
.dizi-satir input[type='radio'] {
  width: 1.1rem;
  min-height: 0;
  flex: none;
}
.madde-kutu {
  display: grid;
  gap: 0.35rem;
}
.madde-detay {
  margin-left: 0.5rem;
  min-height: 3rem;
  font-size: 0.9rem;
}
.yaml-kutu {
  display: grid;
  gap: 0.4rem;
}
.yaml-alt {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  flex-wrap: wrap;
}
.ipucu {
  font-size: 0.8rem;
  color: var(--soluk);
  margin: 0;
}
@media (max-width: 540px) {
  .ikili {
    grid-template-columns: 1fr;
  }
}
</style>
