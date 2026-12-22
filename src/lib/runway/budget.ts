import { CATEGORIES, SLUGS, type Slug } from '../categories'
import { fmtDay, type Day } from '../date'
import { floorTo } from './runway'

export const PRESETS = {
  hemat: { name: 'Hemat', need: 0.7, want: 0.1 },
  seimbang: { name: 'Seimbang', need: 0.7, want: 2 / 15 },
  fleksibel: { name: 'Fleksibel', need: 0.65, want: 0.25 },
} as const
export type Preset = keyof typeof PRESETS
export type Limits = Record<Slug, number>

// Proporsi kategori kebutuhan dari frame 13 (jumlah 1.050).
const NEED_WEIGHT: Partial<Limits> = { makan: 500, pribadi: 180, transport: 150, fotokopi: 45, laundry: 60, iuran: 30, lainnya: 85 }

/** Bagi total ke batas per kategori. Sisanya (tabungan) tidak dialokasikan. */
export function allocateBudget(total: number, preset: Preset, obligations: Partial<Limits> = {}): Limits {
  const p = PRESETS[preset]
  const need = Math.round(total * p.need)
  const limits = Object.fromEntries(CATEGORIES.map((c) => [c.slug,
    Math.round((c.kind === 'want' ? total * p.want : (need * NEED_WEIGHT[c.slug]!) / 1050) / 1000) * 1000])) as Limits
  // Pembulatan ditampung di makan supaya jumlahnya pas.
  limits.makan += need - SLUGS.reduce((s, c) => s + (c === 'jajan' ? 0 : limits[c]), 0)

  // Tagihan wajib harus muat; kekurangannya diambil sebanding dari ruang kosong kategori lain.
  let short = 0
  for (const c of SLUGS) {
    const min = obligations[c] ?? 0
    if (limits[c] < min) { short += min - limits[c]; limits[c] = min }
  }
  const room = (c: Slug) => limits[c] - (obligations[c] ?? 0)
  const totalRoom = SLUGS.reduce((s, c) => s + room(c), 0)
  let left = Math.min(short, totalRoom)
  const take = totalRoom ? left / totalRoom : 0
  for (const c of SLUGS) {
    const cut = Math.min(left, room(c), Math.ceil((room(c) * take) / 1000) * 1000)
    limits[c] -= cut
    left -= cut
  }
  return limits
}

export type Level = 'ok' | 'warn' | 'over'
type UsageInput = { slug: Slug; spent: number; limit: number; reserved: number; nextDue: Day | null }
export type Usage = UsageInput & { pct: number; level: Level; badge: string }

const ratio = (spent: number, limit: number) => (limit > 0 ? spent / limit : spent > 0 ? 1 : 0)
const levelOf = (spent: number, limit: number): Level => {
  const r = ratio(spent, limit)
  return r >= 1 ? 'over' : r >= 0.8 ? 'warn' : 'ok'
}

export function categoryUsage(i: UsageInput): Usage {
  const level = levelOf(i.spent, i.limit)
  // Pembulatan tidak boleh menampilkan ambang yang belum tercapai (79,9% bukan 80%).
  const pct = Math.min(Math.round(ratio(i.spent, i.limit) * 100), { ok: 79, warn: 99, over: Infinity }[level])
  return { ...i, pct, level, badge: level === 'over' ? 'Habis' : i.spent === 0 && i.nextDue ? fmtDay(i.nextDue) : `${pct}%` }
}

export function crossedThreshold(before: number, after: number, limit: number, on: { warn80: boolean; warn100: boolean }): 80 | 100 | null {
  const a = ratio(before, limit), b = ratio(after, limit)
  if (on.warn100 && a < 1 && b >= 1) return 100
  if (on.warn80 && a < 0.8 && b >= 0.8) return 80
  return null
}

export type Move = { from: Slug; to: Slug; amount: number; fromPct: number }

export function suggestMove(all: Usage[], to: Slug): Move | null {
  const target = all.find((u) => u.slug === to)
  if (!target) return null
  // Uang untuk tagihan yang belum dibayar tidak boleh dipinjam.
  const free = (u: Usage) => u.limit - u.spent - u.reserved
  const donor = all.filter((u) => u.slug !== to && u.level === 'ok').sort((a, b) => free(b) - free(a))[0]
  if (!donor) return null
  const need = Math.ceil((target.spent / 0.8 - target.limit + 1) / 5000) * 5000
  let amount = Math.min(floorTo(free(donor) * 0.5, 5000), need)
  while (amount > 0 && levelOf(donor.spent, donor.limit - amount) !== 'ok') amount -= 5000
  return amount > 0 ? { from: donor.slug, to, amount, fromPct: donor.pct } : null
}
