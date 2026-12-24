import { categoryName, type Slug } from '../categories'
import { fmtMid, type Day } from '../date'
import { rupiah } from '../format'
import type { AdaptiveSuggestion } from './adaptive'
import { risingStreak, type Week } from './weeks'

export type ReportFacts = { totalOut: number; categories: { slug: Slug; spent: number }[]; daily: { day: Day; spent: number }[]; days: number }

/** `days` = hari yang sudah berjalan; periode dibandingkan lewat rata-rata per hari supaya adil. */
export function buildInsights(cur: ReportFacts, prev: ReportFacts | null, unit = 'periode'): string[] {
  const out: string[] = []
  const top = [...cur.categories].sort((a, b) => b.spent - a.spent)[0]
  if (top?.spent) out.push(`Pengeluaran terbesar: ${categoryName(top.slug)}, ${rupiah(top.spent)} (${Math.round((top.spent / cur.totalOut) * 100)}% dari total).`)
  const peak = [...cur.daily].sort((a, b) => b.spent - a.spent)[0]
  if (peak?.spent) out.push(`Hari paling boros: ${fmtMid(peak.day)}, ${rupiah(peak.spent)}.`)
  if (prev?.totalOut && cur.totalOut) {
    const change = Math.round((cur.totalOut / cur.days / (prev.totalOut / prev.days) - 1) * 100)
    out.push(change === 0 ? `Rata-rata harianmu sama dengan ${unit} lalu.` : `Rata-rata harianmu ${Math.abs(change)}% ${change < 0 ? 'lebih hemat' : 'lebih boros'} dari ${unit} lalu.`)
  }
  return out
}

export type Habit = { title: string; text: string; href?: string }
/** Pola yang bisa ditindaklanjuti; yang datanya tidak cukup tidak ditampilkan. */
export function buildHabits({ weeks, adaptive, small, totalOut }: { weeks: Week[]; adaptive: AdaptiveSuggestion | null; small: number; totalOut: number }): Habit[] {
  const out: Habit[] = [], streak = risingStreak(weeks), share = totalOut ? Math.round((small / totalOut) * 100) : 0
  if (adaptive) out.push({ title: 'Hari kuliah penuh lebih boros', text: `Makan rata-rata ${rupiah(adaptive.busyAvg)}, dibanding ${rupiah(adaptive.lightAvg)} di hari lain.`, href: '/rencana' })
  if (streak) out.push({ title: `${categoryName(streak.slug)} naik 3 minggu berturut-turut`, text: `${streak.values.map(rupiah).join(' → ')} per minggu.` })
  if (share >= 25) out.push({ title: 'Pengeluaran kecil menumpuk', text: `Transaksi di bawah Rp20.000 totalnya ${rupiah(small)}, ${share}% dari pengeluaran.` })
  return out
}
