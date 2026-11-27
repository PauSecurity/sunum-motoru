<script setup lang="ts">
import type { SahneOf } from '#shared/ders'
import type { OzelDurum, Rol } from '#shared/protokol'

// Özel sahneyi iframe içinde açar ve /ders-sdk.js ile postMessage üzerinden konuşur.
// iframe'den gelen istekler odaya (WebSocket) iletilir, odadan gelenler iframe'e.
const props = defineProps<{
  sahne: SahneOf<'ozel'>
  etkinlikId: string | null
  yuz: 'sahne' | 'ogrenci' | 'panel'
  rol: Rol
  ozel: OzelDurum | null
  ben?: { id: string; ad: string; grup: string | null } | null
  onizleme?: boolean
}>()

const bag = inject(ODA_BAGLANTISI, null)
const cerceve = ref<HTMLIFrameElement | null>(null)
const src = computed(() => props.sahne.dosyalar?.[props.yuz] ?? '')

function ilet(m: unknown) {
  cerceve.value?.contentWindow?.postMessage(m, location.origin)
}

function durumYolla() {
  ilet({
    ders: 'durum',
    durum: JSON.parse(
      JSON.stringify({
        ben: { rol: props.rol, id: props.ben?.id ?? null, ad: props.ben?.ad ?? null, grup: props.ben?.grup ?? null },
        ayar: props.sahne.ayar ?? {},
        etkinlikId: props.etkinlikId,
        bagli: !!bag && !!props.etkinlikId,
        onizleme: !!props.onizleme,
        ortak: props.ozel?.ortak ?? {},
        kendi: props.ozel?.kendi ?? {},
        kisiler: props.ozel?.kisiler ?? null,
      }),
    ),
  })
}

watch(() => [props.ozel, props.etkinlikId, props.ben], durumYolla)

function mesaj(e: MessageEvent) {
  if (e.source !== cerceve.value?.contentWindow || e.origin !== location.origin) return
  const m = e.data
  if (!m || typeof m !== 'object' || typeof m.ders !== 'string') return
  if (m.ders === 'hazir') return durumYolla()
  // Önizlemeler sadece görüntüdür; odaya bir şey göndermez
  if (!bag || !props.etkinlikId || props.onizleme) return
  if (['gonder', 'kaydet', 'ortak', 'puan'].includes(m.ders)) {
    bag.gonder({ t: 'ozel', etkinlikId: props.etkinlikId, islem: m.ders, veri: m.veri, hedef: m.hedef, kime: m.kime })
  }
}

let birak: (() => void) | undefined
onMounted(() => {
  window.addEventListener('message', mesaj)
  birak = bag?.olayDinle(m => {
    if (m.etkinlikId !== props.etkinlikId) return
    if (m.t === 'olay') ilet({ ders: 'olay', veri: m.veri, kimden: m.kimden })
    else ilet({ ders: 'komut', komut: m.komut, veri: m.veri })
  })
})
onBeforeUnmount(() => {
  window.removeEventListener('message', mesaj)
  birak?.()
})
</script>

<template>
  <iframe
    ref="cerceve"
    class="ozel-sahne"
    :src="src"
    allow="fullscreen; autoplay; camera; microphone; clipboard-write; accelerometer; gyroscope"
    @load="durumYolla"
  />
</template>

<style scoped>
.ozel-sahne {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border: 0;
  background: var(--zemin);
}
</style>
