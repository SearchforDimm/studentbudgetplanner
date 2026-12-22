import type { Slug } from '../categories'
import { addDays, diffDays, nextOccurrence, weekday, type Day, type Recurrence } from '../date'

export type Adaptive = { ratio: number; busyDays: number[] }
export type RunwayInput = {
  today: Day
  balance: number // saldo sekarang, sudah dikurangi belanja hari ini
  nextIncomeDate: Day
  reserved: number // kebutuhan wajib yang belum dibayar sebelum uang masuk
  recentDailySpend: number[]
  spentToday: number // di luar pembayaran kebutuhan wajib
  override?: number | null
  adaptive?: Adaptive | null
}
export type Runway = {
  daysToIncome: number
  nextIncomeDate: Day
  reserved: number
  freeMoney: number // sekarang
  freeAtStart: number // awal hari ini; dasar semua hitungan supaya batas tidak menyusut saat belanja
  safeDailyLimit: number
  spentToday: number
  remainingToday: number
  tomorrowLimit: number
  avgDailySpend: number
  hasHistory: boolean
  runwayDays: number
  runOutDate: Day | null
  shortfall: number
  status: 'aman' | 'kurang'
}

/** Rata-rata per hari, dibulatkan ke ribuan. */
export const average = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) / n.length / 1000) * 1000
export const floorTo = (n: number, step: number) => Math.floor(n / step) * step

/** Bagi uang ke hari penuh dan hari ringan dengan total yang tetap sama. */
export function splitAdaptive(free: number, from: Day, days: number, { ratio, busyDays }: Adaptive) {
  const busyCount = Array.from({ length: days }, (_, i) => weekday(addDays(from, i))).filter((w) => busyDays.includes(w)).length
  const lightCount = days - busyCount
  const light = Math.round(free / (busyCount * ratio + lightCount) / 1000) * 1000
  if (!busyCount || !lightCount) return { busyLimit: floorTo(free / days, 100), lightLimit: floorTo(free / days, 100), busyCount, lightCount }
  return { busyLimit: floorTo((free - lightCount * light) / busyCount, 100), lightLimit: light, busyCount, lightCount }
}

function limitFor(day: Day, free: number, days: number, input: RunwayInput) {
  if (free <= 0) return 0
  if (input.adaptive) {
    const s = splitAdaptive(free, day, days, input.adaptive)
    return input.adaptive.busyDays.includes(weekday(day)) ? s.busyLimit : s.lightLimit
  }
  const even = floorTo(free / days, 100)
  return input.override ? Math.min(input.override, even) : even
}

export function computeRunway(input: RunwayInput): Runway {
  const { today, spentToday, reserved, recentDailySpend } = input
  const daysToIncome = Math.max(1, diffDays(today, input.nextIncomeDate))
  const freeMoney = input.balance - reserved
  const freeAtStart = freeMoney + spentToday
  const safeDailyLimit = limitFor(today, freeAtStart, daysToIncome, input)
  const pattern = recentDailySpend.length ? average(recentDailySpend) : 0
  const hasHistory = pattern > 0
  // Pola dibulatkan ke ribuan karena memang perkiraan. Belum ada riwayat: anggap belanja tepat di batasnya.
  const avgDailySpend = hasHistory
    ? pattern
    : Math.max(0, Math.floor(freeAtStart / daysToIncome))
  const shortfall = Math.max(0, avgDailySpend * daysToIncome - freeAtStart)
  const runwayDays = shortfall === 0 ? daysToIncome : freeAtStart <= 0 ? 0 : Math.min(daysToIncome, Math.floor(freeAtStart / avgDailySpend))
  return {
    daysToIncome, nextIncomeDate: input.nextIncomeDate, reserved, freeMoney, freeAtStart, safeDailyLimit, spentToday,
    remainingToday: Math.max(0, safeDailyLimit - spentToday),
    tomorrowLimit: daysToIncome > 1 ? limitFor(addDays(today, 1), freeMoney, daysToIncome - 1, input) : 0,
    avgDailySpend, hasHistory, runwayDays,
    runOutDate: shortfall > 0 ? addDays(today, runwayDays) : null,
    shortfall,
    status: shortfall > 0 ? 'kurang' : 'aman',
  }
}

export function computeProjection(r: Runway, today: Day) {
  return Array.from({ length: r.daysToIncome + 1 }, (_, i) => ({
    day: addDays(today, i),
    pattern: r.freeAtStart - r.avgDailySpend * i,
    limit: Math.max(0, Math.round(r.freeAtStart * (1 - i / r.daysToIncome))),
  }))
}

/** Tujuh hari penuh terakhir. Hari ini tidak ikut karena belum selesai. */
export function recentDailySpend(byDay: Map<Day, number>, today: Day, since: Day): number[] {
  const n = Math.min(7, Math.max(0, diffDays(since, today)))
  return Array.from({ length: n }, (_, i) => byDay.get(addDays(today, -i - 1)) ?? 0)
}

export type ObligationSource = 'routine' | 'academic' | 'organization' | 'planned'
export type Obligation = {
  id: string
  name: string
  category: Slug
  amount: number
  dueDate: Day
  recurrence: Recurrence
  recurrenceDay: number
  source: ObligationSource
  done: boolean
}
export type Upcoming = Obligation & { due: Day }

/** Semua jatuh tempo yang belum dibayar sebelum `until`, termasuk yang sudah lewat. */
export function expandObligations(list: Obligation[], until: Day): Upcoming[] {
  const out: Upcoming[] = []
  for (const o of list) {
    if (o.done) continue
    for (let due = o.dueDate; due < until; due = nextOccurrence(due, o.recurrence, o.recurrenceDay)) {
      out.push({ ...o, due })
      if (o.recurrence === 'once') break
    }
  }
  return out.sort((a, b) => a.due.localeCompare(b.due) || a.name.localeCompare(b.name))
}
