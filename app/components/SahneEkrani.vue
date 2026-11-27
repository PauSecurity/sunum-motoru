<script setup lang="ts">
import type { EtkinlikGorunumu, Meme, OdaBilgisi, OgretmenKomutu, OzelDurum, SiraSatiri, Yuz } from '#shared/protokol'
import { aciklamaliTurler } from '~/turler'

// Projeksiyona giden ekran. Sadece çıktıdır: düğme yok, fare kontrol göstermez.
// Yönetim klavyeyle (aynı bilgisayar yansıtılıyorsa) ya da panelden yapılır.
const props = defineProps<{
  yuz: Yuz
  etkinlik: EtkinlikGorunumu | null
  ozel: OzelDurum | null
  siralama: SiraSatiri[] | null
  oda: OdaBilgisi
  qr: boolean
  meme: Meme | null
  ogrenciSayisi: number
  adimNo: number
  adimSayisi: number
  koptu?: boolean
  // Panel içindeki sunum modunda Esc ile çıkılır
  cikilabilir?: boolean
}>()
const emit = defineEmits<{ komut: [k: OgretmenKomutu]; cik: [] }>()

const yardim = ref(false)
const imlecGorunur = ref(false)
let imlecZamani: ReturnType<typeof setTimeout> | undefined

function fareOynadi() {
  imlecGorunur.value = true
  clearTimeout(imlecZamani)
  imlecZamani = setTimeout(() => (imlecGorunur.value = false), 1500)
}

function tamEkran() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen().catch(() => {})
}

function asama(hedef: 'sonuc' | 'aciklama') {
  const e = props.etkinlik
  if (!e || props.yuz.sahne.tur === 'ozel') return
  if (hedef === 'aciklama' && !aciklamaliTurler.includes(props.yuz.sahne.tur) && e.asama === 'cevap') return
  emit('komut', { ad: 'etkinlik', id: e.id, asama: e.asama === hedef ? (hedef === 'aciklama' ? 'sonuc' : 'cevap') : hedef })
}

function tus(e: KeyboardEvent) {
  if (e.ctrlKey || e.metaKey || e.altKey) return
  if ((e.target as HTMLElement).closest?.('input, textarea, select')) return
  const t = e.key.toLowerCase()
  if (t === 'escape') {
    if (yardim.value) yardim.value = false
    else if (props.meme) emit('komut', { ad: 'memeKapat' })
    else if (props.qr) emit('komut', { ad: 'qr', acik: false })
    else if (props.oda.haritaAcik) emit('komut', { ad: 'harita', acik: false })
    else if (props.cikilabilir) emit('cik')
    return
  }
  if (t === 'm') return !e.repeat && emit('komut', { ad: 'meme', hedef: 'sahne' })
  if (props.meme) return
  switch (t) {
    case 'arrowright':
    case 'pagedown':
    case ' ':
      e.preventDefault()
      emit('komut', { ad: 'ileri' })
      break
    case 'arrowleft':
    case 'pageup':
      e.preventDefault()
      emit('komut', { ad: 'geri' })
      break
    case 'home':
      emit('komut', { ad: 'adim', no: 0 })
      break
    case 'end':
      emit('komut', { ad: 'adim', no: props.adimSayisi - 1 })
      break
    case 'q':
      emit('komut', { ad: 'qr', acik: !props.qr })
      break
    case 's':
      asama('sonuc')
      break
    case 'c':
      asama('aciklama')
      break
    case 'f':
      tamEkran()
      break
    case 'h':
    case '?':
      yardim.value = !yardim.value
      break
  }
}

onMounted(() => window.addEventListener('keydown', tus))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', tus)
  clearTimeout(imlecZamani)
})
</script>

<template>
  <div class="sahne-ekrani" :class="{ 'imlec-gizli': !imlecGorunur }" @mousemove="fareOynadi">
    <SahneGoster
      :yuz="yuz"
      :etkinlik="etkinlik"
      :ozel="ozel"
      :siralama="siralama"
      :bolumler="oda.bolumler"
      rol="sahne"
      tiklanabilir
      @git="emit('komut', { ad: 'adim', no: $event })"
    />

    <Transition name="solma">
      <div v-if="qr" class="katman qr-katman">
        <KatilimQr :kod="oda.kod" :adres="oda.adres" buyuk />
        <p class="soluk">{{ ogrenciSayisi }} kişi bağlı</p>
      </div>
    </Transition>

    <Transition name="solma">
      <div v-if="yardim" class="katman yardim" @click="yardim = false">
        <dl>
          <dt>→ Boşluk</dt><dd>Sonraki adım</dd>
          <dt>←</dt><dd>Önceki adım</dd>
          <dt>Q</dt><dd>Katılım QR'ı</dd>
          <dt>S</dt><dd>Sonuçları göster / gizle</dd>
          <dt>C</dt><dd>Doğru cevabı göster</dd>
          <dt>M</dt><dd>Meme</dd>
          <dt>F</dt><dd>Tam ekran</dd>
          <dt>Esc</dt><dd>{{ cikilabilir ? 'Kapat / panele dön' : 'Kapat' }}</dd>
        </dl>
      </div>
    </Transition>

    <Transition name="solma">
      <HaritaKatmani v-if="oda.haritaAcik" :ders-id="oda.dersId" />
    </Transition>

    <div class="ilerleme" :style="{ width: `${((adimNo + 1) / adimSayisi) * 100}%` }" />
    <span v-if="koptu" class="koptu" title="Bağlantı koptu" />
    <MemeKatmani :meme="meme" @kapat="emit('komut', { ad: 'memeKapat' })" />
  </div>
</template>

<style scoped>
.sahne-ekrani {
  position: fixed;
  inset: 0;
  z-index: 40;
  overflow: hidden;
  background: var(--zemin);
}

.imlec-gizli,
.imlec-gizli :deep(*) {
  cursor: none !important;
}

.katman {
  position: absolute;
  inset: 0;
  z-index: 50;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1.5rem;
  background: color-mix(in srgb, var(--zemin) 96%, transparent);
}

.yardim dl {
  display: grid;
  grid-template-columns: auto auto;
  gap: 0.6rem 2rem;
  font-size: 1.4rem;
}

.yardim dt {
  font-family: var(--mono);
  color: var(--vurgu);
  text-align: right;
}

.yardim dd {
  margin: 0;
}

.ilerleme {
  position: absolute;
  left: 0;
  bottom: 0;
  height: 3px;
  background: var(--vurgu);
  opacity: 0.6;
  transition: width 0.3s;
}

.koptu {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  z-index: 70;
  width: 0.7rem;
  height: 0.7rem;
  border-radius: 50%;
  background: var(--hata);
}

.solma-enter-active,
.solma-leave-active {
  transition: opacity 0.2s;
}

.solma-enter-from,
.solma-leave-to {
  opacity: 0;
}
</style>
