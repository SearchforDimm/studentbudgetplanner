import type { Day } from '../date'
import { computeRunway, type Runway, type RunwayInput } from './runway'

export type Verdict = 'aman' | 'hati-hati' | 'belum-sekarang'
export type SimulationInput = RunwayInput & {
  price: number
  date: Day
  nextIncomeAmount: number
  category: { spent: number; limit: number }
}
export type Simulation = {
  before: Runway
  after: Runway
  categoryPctBefore: number
  categoryPctAfter: number
  verdict: Verdict
  saferDate: Day | null
}

export function simulatePurchase(i: SimulationInput): Simulation {
  const before = computeRunway(i)
  const later = i.date >= i.nextIncomeDate
  // Pembelian disisihkan seperti kebutuhan wajib, jadi batas hari ini ikut turun.
  const after = later ? before : computeRunway({ ...i, reserved: i.reserved + i.price })
  const pct = (n: number) => (i.category.limit > 0 ? Math.floor((n / i.category.limit) * 100) : n > 0 ? 100 : 0)
  const categoryPctBefore = pct(i.category.spent)
  const categoryPctAfter = later ? categoryPctBefore : pct(i.category.spent + i.price)
  const affordableLater = i.price <= i.nextIncomeAmount

  let verdict: Verdict = 'aman'
  if (later) verdict = affordableLater ? 'aman' : 'belum-sekarang'
  else if (after.freeMoney < 0 || (before.status === 'aman' && after.status === 'kurang')) verdict = 'belum-sekarang'
  else if (after.safeDailyLimit < before.safeDailyLimit * 0.9 || categoryPctAfter >= 80) verdict = 'hati-hati'

  return { before, after, categoryPctBefore, categoryPctAfter, verdict, saferDate: verdict !== 'aman' && !later && affordableLater ? i.nextIncomeDate : null }
}
