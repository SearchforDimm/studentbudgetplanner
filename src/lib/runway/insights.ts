import { categoryName, type Slug } from '../categories'
import { fmtMid, type Day } from '../date'
import { rupiah } from '../format'

export type ReportFacts = { totalOut: number; categories: { slug: Slug; spent: number }[]; daily: { day: Day; spent: number }[]; days: number }

/** `days` = hari yang sudah berjalan; periode dibandingkan lewat rata-rata per hari supaya adil. */
export function buildInsights(cur: ReportFacts, prev: ReportFacts | null): string[] {
  const out: string[] = []
  const top = [...cur.categories].sort((a, b) => b.spent - a.spent)[0]
  if (top?.spent) out.push(`Pengeluaran terbesar: ${categoryName(top.slug)}, ${rupiah(top.spent)} (${Math.round((top.spent / cur.totalOut) * 100)}% dari total).`)
  const peak = [...cur.daily].sort((a, b) => b.spent - a.spent)[0]
  if (peak?.spent) out.push(`Hari paling boros: ${fmtMid(peak.day)}, ${rupiah(peak.spent)}.`)
  if (prev?.totalOut && cur.totalOut) {
    const change = Math.round((cur.totalOut / cur.days / (prev.totalOut / prev.days) - 1) * 100)
    out.push(change === 0 ? 'Rata-rata harianmu sama dengan periode lalu.' : `Rata-rata harianmu ${Math.abs(change)}% ${change < 0 ? 'lebih hemat' : 'lebih boros'} dari periode lalu.`)
  }
  return out
}
