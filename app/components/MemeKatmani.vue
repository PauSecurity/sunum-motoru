<script setup lang="ts">
// Tam ekran meme. Hangi memenin açılacağına sunucu (ya da sunum modu) karar verir;
// bu bileşen sadece gösterir. Tarayıcı sesli oynatmaya izin vermezse sessiz başlar
// ve "sesi aç" düğmesi gösterir.
const props = defineProps<{ meme: { id: number; dosya: string } | null }>()
const emit = defineEmits<{ kapat: [] }>()

const video = ref<HTMLVideoElement | null>(null)
const sessiz = ref(false)
const videoMu = computed(() => /\.(mp4|webm|mov)$/i.test(props.meme?.dosya ?? ''))

watch(
  () => props.meme?.id,
  async id => {
    if (!id) return
    sessiz.value = false
    await nextTick()
    const v = video.value
    if (!v) return
    v.muted = false
    try {
      await v.play()
    } catch {
      v.muted = true
      sessiz.value = true
      v.play().catch(() => {})
    }
  },
  { immediate: true },
)

function sesiAc(e: Event) {
  e.stopPropagation()
  if (video.value) video.value.muted = false
  sessiz.value = false
}
</script>

<template>
  <Transition name="meme">
    <div v-if="meme" class="meme-katmani" @click="emit('kapat')">
      <video v-if="videoMu" ref="video" :key="meme.id" :src="meme.dosya" playsinline @ended="emit('kapat')" />
      <img v-else :src="meme.dosya" alt="">
      <button v-if="sessiz" class="dugme dugme--ana ses" @click="sesiAc">🔊 Sesi aç</button>
    </div>
  </Transition>
</template>

<style scoped>
.meme-katmani {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2vmin;
  overflow: hidden;
  background: rgb(0 0 0 / 0.94);
}

.meme-katmani video,
.meme-katmani img {
  display: block;
  width: 100%;
  height: 100%;
  max-width: 96vw;
  max-height: 96dvh;
  min-width: 0;
  min-height: 0;
  object-fit: contain;
}

.ses {
  position: absolute;
  bottom: 2rem;
  left: 50%;
  transform: translateX(-50%);
}

.meme-enter-active {
  transition: transform 0.15s, opacity 0.15s;
}

.meme-enter-from {
  transform: scale(0.9);
  opacity: 0;
}
</style>
