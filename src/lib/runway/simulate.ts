import { addDays, addMonths, diffDays, type Day } from '../date'
import { computeRunway, floorTo, type RunwayInput } from './runway'

export type Risk = 'aman' | 'hati-hati' | 'berisiko'
/** Turun kurang dari 10% masih aman; kehilangan lebih dari 40% batas harian berisiko. */
const riskOf = (after: number, before: number): Risk => (after <= 0 || after < before * 0.6 ? 'berisiko' : after < before * 0.9 ? 'hati-hati' : 'aman')
const lastsFor = (free: number, daily: number, days: number) => (daily > 0 && free > 0 ? Math.min(days, Math.floor(free / daily)) : 0)
/** Perbandingan memakai batas rata supaya angka hari kuliah dan akhir pekan tidak tercampur. */
const evenly = (i: RunwayInput) => computeRunway({ ...i, adaptive: null })

export type Options = ReturnType<typeof compareOptions>
/** Beli sekarang, tunda seminggu setelah uang masuk, atau batal. */
export function compareOptions(i: RunwayInput & { price: number; nextIncomeAmount: number; recurrenceDay: number }) {
  const before = evenly(i), after = evenly({ ...i, reserved: i.reserved + i.price })
  const daily = before.safeDailyLimit, days = before.daysToIncome
  const risk = riskOf(after.safeDailyLimit, daily)
  const affordable = i.price <= i.nextIncomeAmount
  const left = before.freeAtStart - i.price
  return {
    days, daily, free: before.freeMoney, kurang: before.status === 'kurang', avg: before.avgDailySpend,
    now: { free: after.freeMoney, limit: after.safeDailyLimit, risk, runOut: risk === 'aman' ? null : addDays(i.today, lastsFor(left, daily, days)) },
    later: addDays(i.nextIncomeDate, 7), affordable,
    nextPeriodCut: floorTo(i.price / diffDays(i.nextIncomeDate, addMonths(i.nextIncomeDate, 1, i.recurrenceDay)), 100),
    best: risk === 'aman' ? 'sekarang' as const : affordable ? 'tunda' as const : 'batal' as const,
    chart: { start: before.freeAtStart, left, end: left - daily * days },
  }
}

export type Stress = ReturnType<typeof stressTest>
/** Uang masuk telat `late` hari dan ada biaya tambahan `cost`. */
export function stressTest(i: RunwayInput, { late, cost }: { late: number; cost: number }) {
  const before = evenly(i)
  const daily = before.safeDailyLimit, days = before.daysToIncome + late, free = before.freeAtStart - cost
  const limit = free > 0 ? Math.min(daily, floorTo(free / days, 100)) : 0
  return {
    daily, days, limit, free: before.freeMoney - cost, incomeDate: addDays(i.nextIncomeDate, late) as Day,
    lasts: lastsFor(free, daily, days), short: Math.max(0, daily * days - free), risk: riskOf(limit, daily),
  }
}
