<script setup lang="ts">
import { sahneYuzu, type Sahne } from '#shared/ders'
import type { Hedef, OgrenciEtkinlik, OgretmenDurumu, Yuz } from '#shared/protokol'

// Öğretmen paneli. Mantık: CANLI = şu an herkesin gördüğü, SIRADAKİ = hazırlanan.
// Hiçbir şey "Yayınla"ya basmadan yayına gitmez (adıma çift tık hariç).
// Kısayollar (bir kutuya yazmıyorken): → Yayınla, ← önceki adım, M meme
const route = useRoute()
const kod = String(route.params.kod)
const { durum, ders, baglanti, hata, bitis, komut } = useOda<OgretmenDurumu>('ogretmen', kod)

useHead(() => ({ title: ders.value ? `Panel · ${ders.value.ad}` : 'Panel' }))

type Hazirlik = { tur: 'adim'; no: number } | { tur: 'anlik'; sahne: Sahne; sahneyeDe: boolean }

const hazirlik = ref<Hazirlik | null>(null)
const kime = ref<Hedef>({ tur: 'herkes' })
const sekme = ref<'akis' | 'yayin' | 'ogrenciler'>('yayin')
const sunumModu = ref(false)
const anlikAcik = ref(false)
const menuAcik = ref(false)
const siradaNotAcik = ref(true)

onMounted(() => {
  try {
    const k = localStorage.getItem('ogretmen_sirada_not_acik')
    if (k != null) siradaNotAcik.value = k === 'true'
  } catch {}
})

function siradaNotToggle() {
  siradaNotAcik.value = !siradaNotAcik.value
  try {
    localStorage.setItem('ogretmen_sirada_not_acik', String(siradaNotAcik.value))
  } catch {}
}

const sonAdim = computed(() => (ders.value?.adimlar.length ?? 1) - 1)

// Canlı adım değişince sıradaki, bir sonraki adım olur
watch(
  () => [durum.value?.adimNo, ders.value] as const,
  ([no]) => {
    if (no == null || !ders.value) return
    if (hazirlik.value?.tur !== 'anlik') hazirlik.value = { tur: 'adim', no: Math.min(no + 1, sonAdim.value) }
  },
  { immediate: true },
)

// Hedef olan grup ya da kişi odadan gidince herkese dön
watch(durum, d => {
  const h = kime.value
  if (!d) return
  if (h.tur === 'grup' && !d.gruplar.includes(h.grup)) kime.value = { tur: 'herkes' }
  if (h.tur === 'kisi' && !d.ogrenciler.some(o => o.id === h.id)) kime.value = { tur: 'herkes' }
})

const kimeDeger = computed({
  get: () => (kime.value.tur === 'herkes' ? 'herkes' : kime.value.tur === 'grup' ? `g:${kime.value.grup}` : `k:${kime.value.id}`),
  set: (v: string) => {
    kime.value = v.startsWith('g:') ? { tur: 'grup', grup: v.slice(2) } : v.startsWith('k:') ? { tur: 'kisi', id: v.slice(2) } : { tur: 'herkes' }
  },
})

const cevrimici = computed(() => durum.value?.ogrenciler.filter(o => o.cevrimici).length ?? 0)
const canliAdim = computed(() => (ders.value && durum.value ? ders.value.adimlar[durum.value.adimNo] : null))

function baslik(s: Sahne) {
  const k = s as any
  return String(k.baslik ?? k.soru ?? k.metin ?? k.ad ?? s.tur).split('\n')[0] ?? ''
}

function escHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function satirIcBicimle(satir: string) {
  return escHtml(satir)
    .replace(/\*\*(.+?)\*\*/g, '<strong class="not-kalin">$1</strong>')
    .replace(/`([^`]+)`/g, '<code class="not-kod">$1</code>')
}

// Öğretmen notunu gözle taranabilir, renkli bölümlere ve maddelere ayırır (sadece ders.yaml'dan gelir).
function notBicimle(ham?: string | null): string {
  if (!ham) return ''
  const satirlar = ham.split('\n')
  const bloklar: string[] = []
  for (const hamSatir of satirlar) {
    const s = hamSatir.trim()
    if (!s) continue

    if (/^🎯/.test(s)) {
      bloklar.push(`<div class="not-blok not-blok--amac">${satirIcBicimle(s)}</div>`)
    } else if (/^🗣️/.test(s)) {
      bloklar.push(`<div class="not-baslik not-baslik--konusma">${satirIcBicimle(s)}</div>`)
    } else if (/^🌍/.test(s)) {
      bloklar.push(`<div class="not-baslik not-baslik--vaka">${satirIcBicimle(s)}</div>`)
    } else if (/^(💡|🧠|🔥|⚠️)/.test(s)) {
      bloklar.push(`<div class="not-blok not-blok--ipucu">${satirIcBicimle(s)}</div>`)
    } else if (/^(📌|🐧|💻|🕵️)/.test(s)) {
      bloklar.push(`<div class="not-blok not-blok--etkinlik">${satirIcBicimle(s)}</div>`)
    } else if (/^([0-9]+\)|•|-)\s+/.test(s)) {
      const m = s.match(/^([0-9]+\)|•|-)\s+(.*)$/)!
      bloklar.push(
        `<div class="not-madde"><span class="not-isaret">${escHtml(m[1]!)}</span><span class="not-madde-metin">${satirIcBicimle(m[2]!)}</span></div>`,
      )
    } else {
      bloklar.push(`<p class="not-paragraf">${satirIcBicimle(s)}</p>`)
    }
  }
  return bloklar.join('')
}

// Öğrenci etkinlik görünümü (önizleme için, cevapsız)
function ogrenciEtkinligi(id: string | null): OgrenciEtkinlik | null {
  const e = id ? durum.value?.etkinlikler[id] : null
  return e ? { ...e, cevap: null, geriBildirim: null } : null
}

// --- CANLI monitör ---
const canliSahne = computed(() => {
  const d = durum.value!
  const id = d.sahneYuzu.etkinlikId
  return { yuz: d.sahneYuzu, etkinlik: id ? d.etkinlikler[id] : null, ozel: id ? d.ozel[id] : null, siralama: d.siralama }
})
const canliOgrenci = computed(() => {
  const d = durum.value!
  const y = d.ogrenciYuzu
  return { yuz: y, etkinlik: ogrenciEtkinligi(y?.etkinlikId ?? null), ozel: y?.etkinlikId ? d.ozel[y.etkinlikId] : null, kilit: d.kilit }
})

// --- SIRADAKİ monitör ---
const sirada = computed(() => {
  const h = hazirlik.value
  const d = durum.value
  if (!h || !d || !ders.value) return null
  const herkese = kime.value.tur === 'herkes'
  if (h.tur === 'adim') {
    const a = ders.value.adimlar[h.no]
    if (!a) return null
    const proj: Yuz = { id: `h${a.no}`, sahne: sahneYuzu(a), etkinlikId: null }
    const ogr: Yuz | null = a.ogrenci
      ? { id: `h${a.no}o`, sahne: a.ogrenci, etkinlikId: null }
      : d.oda.duzen === 'ayri-ekranlar'
        ? { ...proj, id: `h${a.no}a` }
        : null
    return { etiket: `${a.no + 1}. ${baslik(proj.sahne)}`, not: a.not, sahne: herkese ? { yuz: proj } : null, ogrenci: ogr }
  }
  const y: Yuz = { id: 'anlik', sahne: h.sahne, etkinlikId: null }
  return { etiket: `Anlık: ${baslik(h.sahne)}`, not: undefined, sahne: h.sahneyeDe ? { yuz: y } : null, ogrenci: y }
})

const kimeAdi = computed(() => {
  const h = kime.value
  if (h.tur === 'herkes') return 'herkese'
  if (h.tur === 'grup') return `${h.grup} grubuna`
  return `${durum.value?.ogrenciler.find(o => o.id === h.id)?.ad ?? 'kişiye'}`
})

function yayinla() {
  const h = hazirlik.value
  if (!h) return
  const hedef = kime.value.tur === 'herkes' ? undefined : kime.value
  if (h.tur === 'adim') {
    komut({ ad: 'adim', no: h.no, hedef })
  } else {
    komut({ ad: 'anlik', sahne: h.sahne, hedef: kime.value, sahneyeDe: h.sahneyeDe })
    hazirlik.value = { tur: 'adim', no: Math.min((durum.value?.adimNo ?? 0) + 1, sonAdim.value) }
  }
  kime.value = { tur: 'herkes' }
}

function adimSec(no: number) {
  hazirlik.value = { tur: 'adim', no }
  sekme.value = 'yayin'
}

function adimYayinla(no: number) {
  hazirlik.value = { tur: 'adim', no }
  yayinla()
}

function anlikHazirla(sahne: Sahne, sahneyeDe: boolean) {
  hazirlik.value = { tur: 'anlik', sahne, sahneyeDe }
  anlikAcik.value = false
}

function anlikIptal() {
  hazirlik.value = { tur: 'adim', no: Math.min((durum.value?.adimNo ?? 0) + 1, sonAdim.value) }
}

// Canlıdaki etkinlikler: önce projeksiyondaki
const etkinlikler = computed(() => {
  const d = durum.value
  if (!d) return []
  const sahneId = d.sahneYuzu.etkinlikId
  return Object.values(d.etkinlikler).sort((a, b) => (a.id === sahneId ? -1 : b.id === sahneId ? 1 : 0))
})

function sahnePenceresi() {
  window.open(`/sahne/${kod}`, `sahne-${kod}`, 'popup,width=1280,height=720')
}

function sunumunaGec() {
  sunumModu.value = true
  document.documentElement.requestFullscreen?.().catch(() => {})
}

function sunumdanCik() {
  sunumModu.value = false
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
}

async function adresKopyala() {
  const a = `${(durum.value?.oda.adres || location.origin).replace(/\/$/, '')}/katil?kod=${kod}`
  await navigator.clipboard?.writeText(a).catch(() => {})
}

function menuKomutu(fn: () => void) {
  fn()
  menuAcik.value = false
}

function odayiKapat() {
  if (confirm('Oda kapansın mı? Öğrencilerin bağlantısı kesilir, sonuçlar silinir. Önce "Sonuçları indir" isteyebilirsin.')) {
    komut({ ad: 'kapat' })
  }
}

function puanlariSifirla() {
  if (confirm('Tüm puanlar sıfırlansın mı?')) komut({ ad: 'puanlariSifirla' })
}

function tus(e: KeyboardEvent) {
  if (sunumModu.value) return
  if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest('input, textarea, select, [contenteditable]')) return
  const t = e.key.toLowerCase()
  if (t === 'arrowright') {
    e.preventDefault()
    yayinla()
  } else if (t === 'arrowleft') {
    e.preventDefault()
    komut({ ad: 'geri' })
  } else if (t === 'm' && !e.repeat) {
    komut({ ad: 'meme', hedef: 'sahne' })
  }
}

function disariTik(e: MouseEvent) {
  if (!(e.target as HTMLElement).closest('.ust-menu')) menuAcik.value = false
}

onMounted(() => {
  window.addEventListener('keydown', tus)
  window.addEventListener('click', disariTik)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', tus)
  window.removeEventListener('click', disariTik)
})
</script>

<template>
  <div class="panel">
    <div v-if="bitis" class="ortala">
      <h2>{{ bitis.neden === 'kapandi' ? 'Oda kapandı' : bitis.mesaj }}</h2>
      <NuxtLink to="/ogretmen" class="dugme">Öğretmen sayfası</NuxtLink>
    </div>
    <div v-else-if="!durum || !ders" class="ortala soluk">Bağlanıyor…</div>

    <template v-else>
      <header class="ust">
        <div class="kimlik">
          <NuxtLink to="/ogretmen" class="soluk geri" title="Öğretmen sayfası">←</NuxtLink>
          <span class="nokta" :class="{ 'nokta--acik': baglanti === 'acik', 'nokta--koptu': baglanti === 'koptu' }" />
          <strong class="ders-adi">{{ ders.ad }}</strong>
          <button class="kod mono" title="Katılım adresini kopyala" @click="adresKopyala">{{ kod }}</button>
          <span class="etiket">{{ cevrimici }} bağlı</span>
          <span v-if="durum.kilit" class="etiket uyari">🔒 Ekranlar kilitli</span>
          <span v-if="durum.oda.katilimKapali" class="etiket uyari">Katılım kapalı</span>
        </div>
        <div class="araclar">
          <button
            v-if="ders.ozelSahneler.includes('harita')"
            class="dugme dugme--kucuk"
            :class="{ 'dugme--acik': durum.oda.haritaAcik }"
            title="Büyük resmi (diyagramı) ekrana getir; eline göster, kapatınca kaldığın yere dönersin"
            @click="komut({ ad: 'harita', acik: !durum.oda.haritaAcik })"
          >
            ◆ Diyagram
          </button>
          <button class="dugme dugme--kucuk" :class="{ 'dugme--acik': durum.qr }" @click="komut({ ad: 'qr', acik: !durum.qr })">QR göster</button>
          <button class="dugme dugme--kucuk" title="Projeksiyon ayrı ekran ya da ayrı bilgisayarsa" @click="sahnePenceresi">Sahne penceresi</button>
          <button class="dugme dugme--kucuk" title="Bu ekran yansıtılıyorsa: tam ekran sunum, Esc ile panele dön" @click="sunumunaGec">Sunum modu</button>
          <div class="ust-menu">
            <button class="dugme dugme--kucuk" aria-label="Diğer" @click="menuAcik = !menuAcik">⋯</button>
            <div v-if="menuAcik" class="menu kart">
              <button @click="menuKomutu(() => komut({ ad: 'kilit', acik: !durum!.kilit }))">
                {{ durum.kilit ? '✓ ' : '' }}Öğrenci ekranlarını kilitle ("Ekrana bak")
              </button>
              <button @click="menuKomutu(() => komut({ ad: 'duzen', duzen: durum!.oda.duzen === 'ayri-ekranlar' ? 'ortak-ekran' : 'ayri-ekranlar' }))">
                {{ durum.oda.duzen === 'ayri-ekranlar' ? '✓ ' : '' }}Slaytlar öğrencilerin ekranında da görünsün
              </button>
              <button @click="menuKomutu(() => komut({ ad: 'puanGoster', acik: !durum!.oda.puanGoster }))">
                {{ durum.oda.puanGoster ? '✓ ' : '' }}Öğrenciler puanını görsün
              </button>
              <button @click="menuKomutu(() => komut({ ad: 'katilim', acik: durum!.oda.katilimKapali }))">
                {{ durum.oda.katilimKapali ? '✓ ' : '' }}Yeni katılımı kapat
              </button>
              <hr>
              <button @click="menuKomutu(() => komut({ ad: 'meme', hedef: 'sahne' }))">Meme: projeksiyonda (M)</button>
              <hr>
              <a :href="`/ogretmen/duzenle/${durum.oda.dersId}`" target="_blank" @click="menuAcik = false">✎ Dersi düzenle (yeni sekme)</a>
              <button @click="menuKomutu(() => komut({ ad: 'dersYenile' }))">↻ Ders değişikliklerini yükle</button>
              <a :href="`/api/odalar/${kod}/sonuclar`" download @click="menuAcik = false">Sonuçları indir (JSON)</a>
              <button @click="menuKomutu(puanlariSifirla)">Puanları sıfırla</button>
              <hr>
              <button class="tehlike" @click="menuKomutu(odayiKapat)">Odayı kapat</button>
            </div>
          </div>
        </div>
      </header>

      <nav class="sekmeler">
        <button :class="{ secili: sekme === 'akis' }" @click="sekme = 'akis'">Akış</button>
        <button :class="{ secili: sekme === 'yayin' }" @click="sekme = 'yayin'">Yayın</button>
        <button :class="{ secili: sekme === 'ogrenciler' }" @click="sekme = 'ogrenciler'">Öğrenciler ({{ durum.ogrenciler.length }})</button>
      </nav>

      <div class="govde">
        <aside class="sutun sol" :class="{ gizli: sekme !== 'akis' }">
          <PanelAkis
            :ders="ders"
            :canli="durum.sahneOzel ? -1 : durum.adimNo"
            :secili="hazirlik?.tur === 'adim' ? hazirlik.no : null"
            @sec="adimSec"
            @yayinla="adimYayinla"
          />
        </aside>

        <main class="sutun orta" :class="{ gizli: sekme !== 'yayin' }">
          <div class="monitorler">
            <!-- CANLI -->
            <div class="kolon">
              <PanelMonitor baslik="CANLI" canli :oda="durum.oda" :sahne="canliSahne" :ogrenci="canliOgrenci">
                <template #baslik>
                  <span class="monitor-etiket">
                    {{ durum.sahneOzel ? 'Anlık içerik' : canliAdim ? `${canliAdim.no + 1}. ${baslik(sahneYuzu(canliAdim))}` : '' }}
                  </span>
                  <button v-if="durum.sahneOzel" class="dugme dugme--kucuk" @click="komut({ ad: 'sahneyiTemizle' })">Adıma dön</button>
                </template>
              </PanelMonitor>

              <p v-if="durum.farkliSayisi" class="uyari-satir">
                {{ durum.farkliSayisi }} öğrenci farklı içerik görüyor.
                <button class="dugme dugme--kucuk" @click="komut({ ad: 'hedefleriTemizle' })">Herkesi eşitle</button>
              </p>

              <!-- eslint-disable-next-line vue/no-v-html -->
              <div v-if="canliAdim?.not && !durum.sahneOzel" class="kart not-kart">
                <div class="not-ust">
                  <span>📖 ÖĞRETMEN ANLATIM REHBERİ (CANLI ADIM)</span>
                </div>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div class="not-icerik" v-html="notBicimle(canliAdim.not)" />
              </div>

              <PanelEtkinlik
                v-for="e in etkinlikler"
                :key="e.id"
                :etkinlik="e"
                :ozel="durum.ozel[e.id]"
                :cevrimici="cevrimici"
                :baslik="baslik(e.sahne)"
                @komut="komut"
              />
            </div>

            <!-- SIRADAKİ -->
            <div class="kolon">
              <PanelMonitor
                v-if="sirada"
                baslik="SIRADAKİ"
                :oda="durum.oda"
                :sahne="sirada.sahne"
                :ogrenci="{ yuz: sirada.ogrenci }"
              >
                <template #baslik>
                  <span class="monitor-etiket">{{ sirada.etiket }}</span>
                  <button v-if="hazirlik?.tur === 'anlik'" class="dugme dugme--kucuk dugme--hayalet" @click="anlikIptal">İptal</button>
                </template>
              </PanelMonitor>

              <div class="yayinla-satir">
                <label class="kime">
                  <span class="soluk">Kime</span>
                  <select v-model="kimeDeger" class="girdi">
                    <option value="herkes">Herkes</option>
                    <optgroup v-if="durum.gruplar.length" label="Grup">
                      <option v-for="g in durum.gruplar" :key="g" :value="`g:${g}`">{{ g }}</option>
                    </optgroup>
                    <optgroup v-if="durum.ogrenciler.length" label="Kişi">
                      <option v-for="o in durum.ogrenciler" :key="o.id" :value="`k:${o.id}`">{{ o.ad }}</option>
                    </optgroup>
                  </select>
                </label>
                <button class="dugme dugme--ana dugme--buyuk yayinla" :disabled="!sirada" @click="yayinla">
                  Yayınla <span class="soluk-koyu">({{ kimeAdi }}) →</span>
                </button>
              </div>
              <p v-if="kime.tur !== 'herkes'" class="soluk kucuk">Sadece {{ kimeAdi }} gider; projeksiyon ve diğerleri değişmez.</p>

              <div class="kart anlik-kutu">
                <button class="anlik-baslik" @click="anlikAcik = !anlikAcik">{{ anlikAcik ? '−' : '+' }} Anlık içerik hazırla</button>
                <PanelAnlik v-if="anlikAcik" :ozel-sahneler="ders.ozelSahneler" @hazirla="anlikHazirla" />
              </div>

              <div
                v-if="sirada?.not"
                class="kart not-kart not-kart--siradaki"
                :class="{ 'not-kart--kapali': !siradaNotAcik }"
              >
                <button
                  type="button"
                  class="not-ust not-ust--siradaki not-ust--tiklanabilir"
                  :aria-expanded="siradaNotAcik"
                  title="Öğretmen notunu aç / kapat"
                  @click="siradaNotToggle"
                >
                  <span>⏭ SIRADAKİ ADIMIN NOTU</span>
                  <span class="not-durum-isaret" aria-hidden="true">{{ siradaNotAcik ? '▾' : '▸' }}</span>
                </button>
                <!-- eslint-disable-next-line vue/no-v-html -->
                <div v-if="siradaNotAcik" class="not-icerik" v-html="notBicimle(sirada.not)" />
              </div>
            </div>
          </div>
        </main>

        <aside class="sutun sag" :class="{ gizli: sekme !== 'ogrenciler' }">
          <PanelOgrenciler :durum="durum" :kime="kime" @komut="komut" @kime="kime = $event" />
          <details v-if="durum.siralama.some(s => s.puan)" class="siralama">
            <summary>Sıralama</summary>
            <ol>
              <li v-for="(s, i) in durum.siralama" :key="i"><span>{{ s.ad }}</span> <span class="mono">{{ s.puan }}</span></li>
            </ol>
          </details>
        </aside>
      </div>

      <SahneEkrani
        v-if="sunumModu"
        :yuz="durum.sahneYuzu"
        :etkinlik="canliSahne.etkinlik ?? null"
        :ozel="canliSahne.ozel ?? null"
        :siralama="durum.sahneYuzu.sahne.tur === 'siralama' ? durum.siralama : null"
        :oda="durum.oda"
        :qr="durum.qr"
        :meme="durum.meme"
        :ogrenci-sayisi="cevrimici"
        :adim-no="durum.adimNo"
        :adim-sayisi="ders.adimlar.length"
        :koptu="baglanti === 'koptu'"
        cikilabilir
        @komut="komut"
        @cik="sunumdanCik"
      />

      <HaritaKatmani
        v-if="durum.oda.haritaAcik"
        :ders-id="durum.oda.dersId"
        kapatilabilir
        @kapat="komut({ ad: 'harita', acik: false })"
      />
    </template>

    <div v-if="baglanti === 'koptu' && !bitis" class="bildirim">Bağlantı koptu, yeniden bağlanıyor…</div>
    <div v-else-if="hata" class="bildirim">{{ hata }}</div>
  </div>
</template>

<style scoped>
.panel {
  height: 100dvh;
  display: flex;
  flex-direction: column;
}

.ortala {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1rem;
}

.ust {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 1rem;
  padding: 0.6rem 1rem;
  border-bottom: 1px solid var(--cizgi);
  background: var(--yuzey);
}

.kimlik,
.araclar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.geri {
  text-decoration: none;
  font-size: 1.2rem;
}

.ders-adi {
  max-width: 16rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.kod {
  padding: 0.1rem 0.6rem;
  font-size: 1.3rem;
  letter-spacing: 0.1em;
  color: var(--vurgu);
  background: none;
  border: 1px dashed var(--cizgi);
  border-radius: 6px;
}

.uyari {
  color: var(--uyari);
  border-color: var(--uyari);
}

.ust-menu {
  position: relative;
}

.menu {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  z-index: 30;
  display: grid;
  width: 21rem;
  padding: 0.35rem;
  box-shadow: 0 10px 30px rgb(0 0 0 / 0.5);
}

.menu button,
.menu a {
  padding: 0.55rem 0.75rem;
  text-align: left;
  font-size: 0.9rem;
  color: var(--metin);
  text-decoration: none;
  background: none;
  border: 0;
  border-radius: 6px;
}

.menu button:hover,
.menu a:hover {
  background: var(--yuzey-2);
}

.menu hr {
  width: 100%;
  margin: 0.25rem 0;
  border: 0;
  border-top: 1px solid var(--cizgi);
}

.menu .tehlike {
  color: var(--hata);
}

.sekmeler {
  display: none;
}

.govde {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: 16rem minmax(0, 1fr) 17rem;
}

.sutun {
  min-height: 0;
  overflow-y: auto;
  padding: 1rem;
}

.sol {
  overflow-x: hidden;
  border-right: 1px solid var(--cizgi);
}

.sag {
  border-left: 1px solid var(--cizgi);
  display: grid;
  align-content: start;
  gap: 1rem;
}

.monitorler {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 1rem;
  align-items: start;
}

.kolon {
  display: grid;
  /* Tek sütunu açıkça minmax(0,1fr) yap: örtük "auto" sütun, geniş (nowrap başlık,
     canlı etkinlik kartı) içerikte max-content'e büyüyüp komşu monitöre taşıyordu. */
  grid-template-columns: minmax(0, 1fr);
  gap: 0.75rem;
  min-width: 0;
}

.monitor-etiket {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.85rem;
}

.uyari-satir {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  margin: 0;
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--uyari);
  border-radius: 8px;
  color: var(--uyari);
  font-size: 0.9rem;
}

.not-kart {
  overflow: hidden;
  border-left: 4px solid var(--vurgu);
  background: linear-gradient(180deg, color-mix(in srgb, var(--vurgu) 5%, var(--yuzey)) 0%, var(--yuzey) 100%);
}

.not-kart--siradaki {
  border-left-color: var(--secenek-4);
  background: linear-gradient(180deg, color-mix(in srgb, var(--secenek-4) 5%, var(--yuzey)) 0%, var(--yuzey) 100%);
  opacity: 0.94;
}

.not-ust {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.45rem 0.9rem;
  font-size: 0.72rem;
  font-weight: 800;
  letter-spacing: 0.07em;
  color: var(--vurgu);
  background: color-mix(in srgb, var(--vurgu) 10%, var(--zemin));
  border-bottom: 1px solid var(--cizgi);
}

.not-ust--siradaki {
  color: var(--secenek-4);
  background: color-mix(in srgb, var(--secenek-4) 12%, var(--zemin));
}

.not-ust--tiklanabilir {
  width: 100%;
  border: 0;
  border-bottom: 1px solid var(--cizgi);
  cursor: pointer;
  user-select: none;
  font-family: inherit;
  transition: background 0.15s ease;
}

.not-ust--tiklanabilir:hover {
  background: color-mix(in srgb, var(--secenek-4) 20%, var(--zemin));
}

.not-kart--kapali .not-ust--tiklanabilir {
  border-bottom: 0;
}

.not-durum-isaret {
  font-size: 0.85rem;
  line-height: 1;
}

.not-icerik {
  padding: 0.85rem 1rem;
  display: grid;
  gap: 0.55rem;
  font-size: 0.95rem;
  line-height: 1.55;
  color: var(--metin);
}

.not-icerik :deep(.not-paragraf) {
  margin: 0;
  padding-left: 0.2rem;
}

.not-icerik :deep(.not-blok) {
  padding: 0.55rem 0.75rem;
  border-radius: 8px;
  font-size: 0.92rem;
  line-height: 1.48;
}

.not-icerik :deep(.not-blok--amac) {
  background: color-mix(in srgb, var(--vurgu) 12%, var(--zemin));
  border: 1px solid color-mix(in srgb, var(--vurgu) 38%, var(--cizgi));
  color: #d9fffb;
  font-weight: 600;
}

.not-icerik :deep(.not-blok--ipucu) {
  background: color-mix(in srgb, var(--uyari) 11%, var(--zemin));
  border: 1px solid color-mix(in srgb, var(--uyari) 38%, var(--cizgi));
  color: #fef3c7;
}

.not-icerik :deep(.not-blok--etkinlik) {
  background: color-mix(in srgb, var(--secenek-4) 13%, var(--zemin));
  border: 1px solid color-mix(in srgb, var(--secenek-4) 40%, var(--cizgi));
  color: #e0e7ff;
}

.not-icerik :deep(.not-baslik) {
  margin-top: 0.25rem;
  padding: 0.35rem 0.65rem;
  border-radius: 6px;
  font-weight: 700;
  font-size: 0.9rem;
}

.not-icerik :deep(.not-baslik--konusma) {
  background: color-mix(in srgb, var(--basari) 14%, var(--zemin));
  border-left: 3px solid var(--basari);
  color: #bbf7d0;
}

.not-icerik :deep(.not-baslik--vaka) {
  background: color-mix(in srgb, var(--uyari) 15%, var(--zemin));
  border-left: 3px solid var(--uyari);
  color: #fde68a;
}

.not-icerik :deep(.not-madde) {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 0.5rem;
  align-items: baseline;
  padding: 0.35rem 0.65rem;
  background: color-mix(in srgb, var(--zemin) 65%, var(--yuzey));
  border: 1px solid color-mix(in srgb, var(--cizgi) 75%, transparent);
  border-radius: 7px;
}

.not-icerik :deep(.not-isaret) {
  font-family: var(--mono);
  font-weight: 800;
  color: var(--vurgu);
  font-size: 0.88rem;
}

.not-icerik :deep(.not-kalin) {
  color: #ffffff;
  font-weight: 750;
}

.not-icerik :deep(.not-kod) {
  padding: 0.1rem 0.4rem;
  border-radius: 5px;
  background: var(--zemin);
  border: 1px solid var(--cizgi);
  color: var(--vurgu);
  font-size: 0.88em;
}

.yayinla-satir {
  display: flex;
  gap: 0.6rem;
  align-items: stretch;
}

.kime {
  display: grid;
  gap: 0.2rem;
  width: 9rem;
  font-size: 0.75rem;
}

.kime .girdi {
  min-height: 2.6rem;
  padding: 0.3rem 0.5rem;
}

.yayinla {
  flex: 1;
}

.soluk-koyu {
  font-weight: 500;
  opacity: 0.75;
}

.kucuk {
  margin: 0;
  font-size: 0.85rem;
}

.anlik-kutu {
  display: grid;
  gap: 0.75rem;
  padding: 0.6rem 0.8rem;
}

.anlik-baslik {
  padding: 0;
  text-align: left;
  font-weight: 600;
  background: none;
  border: 0;
}

.siralama summary {
  cursor: pointer;
  font-weight: 600;
}

.siralama ol {
  padding-left: 1.4rem;
}

@media (max-width: 1400px) {
  .monitorler {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 1100px) {
  .sekmeler {
    display: flex;
    border-bottom: 1px solid var(--cizgi);
  }

  .sekmeler button {
    flex: 1;
    padding: 0.7rem;
    background: none;
    border: 0;
    border-bottom: 2px solid transparent;
    color: var(--soluk);
  }

  .sekmeler button.secili {
    color: var(--metin);
    border-bottom-color: var(--vurgu);
  }

  .govde {
    grid-template-columns: minmax(0, 1fr);
  }

  .sutun {
    border: 0;
  }

  .sutun.gizli {
    display: none;
  }
}
</style>
