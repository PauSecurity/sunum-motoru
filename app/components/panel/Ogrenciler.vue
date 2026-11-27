<script setup lang="ts">
import type { Hedef, OgretmenDurumu, OgretmenKomutu } from '#shared/protokol'

// "kime": Yayınla düğmesinin hedefi. Grup ya da kişi seçmek sadece sıradaki yayını etkiler.
const props = defineProps<{ durum: OgretmenDurumu; kime: Hedef }>()
const emit = defineEmits<{ komut: [k: OgretmenKomutu]; kime: [h: Hedef] }>()

const grupSayisi = ref(4)
const acikMenu = ref<string | null>(null)
const cevrimici = computed(() => props.durum.ogrenciler.filter(o => o.cevrimici).length)

function adDegistir(id: string, ad: string) {
  const yeni = prompt('Yeni ad', ad)
  if (yeni?.trim()) emit('komut', { ad: 'adDegistir', ogrenciId: id, yeniAd: yeni })
}

function at(id: string, ad: string) {
  if (confirm(`${ad} odadan çıkarılsın mı?`)) emit('komut', { ad: 'at', ogrenciId: id })
}

function grupAta(id: string, deger: string) {
  if (deger === '__yeni') {
    const ad = prompt('Grup adı')
    if (ad?.trim()) emit('komut', { ad: 'grupAta', ogrenciId: id, grup: ad })
  } else {
    emit('komut', { ad: 'grupAta', ogrenciId: id, grup: deger || null })
  }
}

function puanVer(id: string) {
  const n = Number(prompt('Kaç puan? (eksi de olabilir)', '5'))
  if (Number.isFinite(n) && n) emit('komut', { ad: 'puanVer', ogrenciId: id, puan: n })
}

const kisiYayinlari = computed(() => props.durum.yayinlar.kisiler)
</script>

<template>
  <div class="ogrenciler">
    <header>
      <h3>Öğrenciler <span class="mono soluk">{{ cevrimici }}/{{ durum.ogrenciler.length }}</span></h3>
    </header>

    <div class="gruplar">
      <input v-model.number="grupSayisi" type="number" min="2" max="20" class="girdi sayi">
      <button class="dugme dugme--kucuk" :disabled="!durum.ogrenciler.length" @click="emit('komut', { ad: 'grupla', sayi: grupSayisi })">Gruplara böl</button>
      <button v-if="durum.gruplar.length" class="dugme dugme--kucuk dugme--hayalet" @click="emit('komut', { ad: 'gruplariSil' })">Grupları sil</button>
    </div>
    <div v-if="durum.gruplar.length" class="grup-listesi">
      <button
        v-for="g in durum.gruplar"
        :key="g"
        class="etiket"
        :class="{ secili: kime.tur === 'grup' && kime.grup === g }"
        title="Sıradakini sadece bu gruba gönder"
        @click="emit('kime', { tur: 'grup', grup: g })"
      >
        {{ g }} · {{ durum.ogrenciler.filter(o => o.grup === g).length }}
        <template v-if="durum.yayinlar.gruplar[g]"> → {{ durum.yayinlar.gruplar[g]!.etiket }}</template>
      </button>
    </div>

    <p v-if="!durum.ogrenciler.length" class="soluk bos">Henüz kimse katılmadı. QR'ı göster.</p>

    <ul class="liste">
      <li v-for="o in durum.ogrenciler" :key="o.id" :class="{ secili: kime.tur === 'kisi' && kime.id === o.id }">
        <div class="satir">
          <span class="nokta" :class="{ 'nokta--acik': o.cevrimici }" />
          <button class="ad" @click="acikMenu = acikMenu === o.id ? null : o.id">{{ o.ad }}</button>
          <span v-if="o.cevapladi" class="tik" title="Cevapladı">✓</span>
          <span v-if="o.grup" class="etiket">{{ o.grup }}</span>
          <span class="mono puan">{{ o.puan }}</span>
          <button class="menu-dugme" aria-label="İşlemler" @click="acikMenu = acikMenu === o.id ? null : o.id">⋯</button>
        </div>
        <p v-if="kisiYayinlari[o.id]" class="yayin">→ {{ kisiYayinlari[o.id]!.etiket }}</p>
        <div v-if="acikMenu === o.id" class="menu">
          <button class="dugme dugme--kucuk" @click="emit('kime', { tur: 'kisi', id: o.id }); acikMenu = null">Sıradakini ona gönder</button>
          <button class="dugme dugme--kucuk" @click="adDegistir(o.id, o.ad)">Ad</button>
          <select class="girdi kucuk" :value="o.grup ?? ''" @change="grupAta(o.id, ($event.target as HTMLSelectElement).value)">
            <option value="">Grup yok</option>
            <option v-for="g in durum.gruplar" :key="g" :value="g">{{ g }}</option>
            <option value="__yeni">Yeni grup…</option>
          </select>
          <button class="dugme dugme--kucuk" @click="puanVer(o.id)">± Puan</button>
          <button class="dugme dugme--kucuk dugme--tehlike" @click="at(o.id, o.ad)">At</button>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.ogrenciler {
  display: grid;
  gap: 0.75rem;
}

h3 {
  margin: 0;
  font-size: 1rem;
}

.gruplar {
  display: flex;
  gap: 0.4rem;
  align-items: center;
}

.sayi {
  width: 4rem;
  min-height: 2rem;
  padding: 0.25rem 0.4rem;
}

.grup-listesi {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
}

.grup-listesi .etiket {
  cursor: pointer;
}

.etiket.secili,
li.secili {
  border-color: var(--uyari);
}

.bos {
  margin: 0;
  font-size: 0.9rem;
}

.liste {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 2px;
}

.liste li {
  padding: 0.3rem 0.4rem;
  border: 1px solid transparent;
  border-radius: 6px;
}

.liste li:hover {
  background: var(--yuzey-2);
}

.satir {
  display: flex;
  align-items: center;
  gap: 0.45rem;
}

.ad {
  flex: 1;
  min-width: 0;
  padding: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-align: left;
  background: none;
  border: 0;
}

.tik {
  color: var(--basari);
}

.puan {
  min-width: 2rem;
  text-align: right;
  color: var(--vurgu);
}

.menu-dugme {
  padding: 0 0.35rem;
  background: none;
  border: 0;
  color: var(--soluk);
}

.yayin {
  margin: 0.1rem 0 0 1rem;
  font-size: 0.75rem;
  color: var(--uyari);
}

.menu {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.4rem;
}

.kucuk {
  width: auto;
  min-height: 2rem;
  padding: 0.2rem 0.4rem;
  font-size: 0.85rem;
}
</style>
