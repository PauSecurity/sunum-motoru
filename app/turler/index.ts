import type { Component } from 'vue'
import type { SahneTuru } from '#shared/ders'
import AnketOgrenci from './anket/Ogrenci.vue'
import AnketPanel from './anket/Panel.vue'
import AnketSahne from './anket/Sahne.vue'
import AcikUcluOgrenci from './acik-uclu/Ogrenci.vue'
import AcikUcluPanel from './acik-uclu/Panel.vue'
import AcikUcluSahne from './acik-uclu/Sahne.vue'
import BayrakOgrenci from './bayrak/Ogrenci.vue'
import BayrakPanel from './bayrak/Panel.vue'
import BayrakSahne from './bayrak/Sahne.vue'
import IsaretleOgrenci from './isaretle/Ogrenci.vue'
import IsaretlePanel from './isaretle/Panel.vue'
import IsaretleSahne from './isaretle/Sahne.vue'
import KelimeBulutuOgrenci from './kelime-bulutu/Ogrenci.vue'
import KelimeBulutuPanel from './kelime-bulutu/Panel.vue'
import KelimeBulutuSahne from './kelime-bulutu/Sahne.vue'
import SoruOgrenci from './soru/Ogrenci.vue'
import SoruPanel from './soru/Panel.vue'
import SoruSahne from './soru/Sahne.vue'

// Yeni bir hazır tür: shared/ders.ts şeması, server/turler mantığı ve burada üç görünüm.
// Listede olmayan türler (kapak, liste, video…) Sunum.vue ile gösterilir.

type Kayit = Partial<Record<SahneTuru, Component>>

export const sahneBilesenleri: Kayit = {
  anket: AnketSahne,
  soru: SoruSahne,
  'acik-uclu': AcikUcluSahne,
  'kelime-bulutu': KelimeBulutuSahne,
  bayrak: BayrakSahne,
  isaretle: IsaretleSahne,
}

export const ogrenciBilesenleri: Kayit = {
  anket: AnketOgrenci,
  soru: SoruOgrenci,
  'acik-uclu': AcikUcluOgrenci,
  'kelime-bulutu': KelimeBulutuOgrenci,
  bayrak: BayrakOgrenci,
  isaretle: IsaretleOgrenci,
}

export const panelBilesenleri: Kayit = {
  anket: AnketPanel,
  soru: SoruPanel,
  'acik-uclu': AcikUcluPanel,
  'kelime-bulutu': KelimeBulutuPanel,
  bayrak: BayrakPanel,
  isaretle: IsaretlePanel,
}

// Doğru cevabı "aç" düğmesi anlamlı olan türler
export const aciklamaliTurler: SahneTuru[] = ['soru', 'bayrak', 'isaretle']
