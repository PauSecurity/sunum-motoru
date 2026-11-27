// Telefonların saati sunucudan farklı olabilir; süreli sorularda sunucu saati kullanılır.
let fark = 0

export function saatAyarla(sunucuSimdi: number) {
  fark = sunucuSimdi - Date.now()
}

export function sunucuSimdi() {
  return Date.now() + fark
}

export const secenekRengi = (i: number) => `var(--secenek-${(i % 6) + 1})`

export const harf = (i: number) => String.fromCharCode(65 + i)
