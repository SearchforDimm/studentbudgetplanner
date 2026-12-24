import { SLUGS, type Slug } from '../categories'
import { addDays, diffDays, type Day } from '../date'

export type Spend = { day: Day; category: Slug; spent: number }
export type Week = { start: Day; end: Day; days: number; total: number; by: Partial<Record<Slug, number>> }

/** Minggu anggaran: tujuh hari sejak awal periode, bukan Senin–Minggu. Minggu terakhir berhenti di `until`. */
export function groupWeeks(spend: Spend[], start: Day, until: Day): Week[] {
  const out: Week[] = []
  for (let s = start; s <= until; s = addDays(s, 7)) {
    const last = addDays(s, 6), end = last < until ? last : until
    const by: Week['by'] = {}
    let total = 0
    for (const x of spend) if (x.day >= s && x.day <= end) { by[x.category] = (by[x.category] ?? 0) + x.spent; total += x.spent }
    out.push({ start: s, end, days: diffDays(s, end) + 1, total, by })
  }
  return out
}

/** Kategori yang rata-rata hariannya naik paling banyak dibanding minggu sebelumnya. */
export function fastestRiser(weeks: Week[]): Slug | null {
  const cur = weeks.at(-1), prev = weeks.at(-2)
  if (!cur || !prev) return null
  const rise = (c: Slug) => (cur.by[c] ?? 0) / cur.days - (prev.by[c] ?? 0) / prev.days
  const top = [...SLUGS].sort((a, b) => rise(b) - rise(a))[0]
  return rise(top) > 0 ? top : null
}

/** Kategori yang totalnya naik di tiga minggu terakhir berturut-turut; yang naik paling banyak. */
export function risingStreak(weeks: Week[]): { slug: Slug; values: number[] } | null {
  if (weeks.length < 3) return null
  return SLUGS.map((slug) => ({ slug, values: weeks.slice(-3).map((w) => w.by[slug] ?? 0) }))
    .filter(({ values: [a, b, c] }) => a > 0 && a < b && b < c)
    .sort((a, b) => (b.values[2] - b.values[0]) - (a.values[2] - a.values[0]))[0] ?? null
}
