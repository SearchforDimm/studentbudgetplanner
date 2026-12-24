const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
const sign = (n: number) => (n < 0 ? '−' : '')

export const rupiah = (n: number) => `${sign(n)}Rp${nf.format(Math.abs(n))}`
/** Rp420rb, Rp1,5jt */
export function rupiahShort(n: number) {
  const a = Math.abs(n)
  if (a >= 1_000_000) return `${sign(n)}Rp${(a / 1_000_000).toLocaleString('id-ID', { maximumFractionDigits: 1 })}jt`
  return a >= 1000 ? `${sign(n)}Rp${nf.format(a / 1000)}rb` : rupiah(n)
}
export const MAX_AMOUNT = 1_000_000_000_000
export const parseRupiah = (s: string) => Math.min(Number(s.replace(/\D/g, '')) || 0, MAX_AMOUNT)
