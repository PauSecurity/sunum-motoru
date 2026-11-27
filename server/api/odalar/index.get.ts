export default defineEventHandler(event => {
  ogretmenGerekli(event)
  return {
    odalar: [...odalar.values()]
      .sort((a, b) => b.olusturma - a.olusturma)
      .map(o => ({
        kod: o.kod,
        dersAd: o.ders.ad,
        ogrenciSayisi: o.ogrenciler.size,
        olusturma: o.olusturma,
      })),
  }
})
