import { describe, expect, it } from 'vitest'
import { buildHabits } from './insights'
import type { RunwayInput } from './runway'
import { bufferFor, planSavings, savingsShare, type Goal } from './savings'
import { compareOptions, stressTest } from './simulate'
import { fastestRiser, groupWeeks, risingStreak, type Spend } from './weeks'

describe('simulasi', () => {
  const base = { today: '2026-10-28', balance: 600_000, nextIncomeDate: '2026-11-09', reserved: 180_000, recentDailySpend: [50_000], spentToday: 0 }
  const opt = (price: number, more: Partial<RunwayInput> = {}) => compareOptions({ ...base, ...more, price, nextIncomeAmount: 1_500_000, recurrenceDay: 9 })
  it('sepatu Rp250rb sama dengan frame Desktop 04', () => {
    expect(opt(250_000)).toMatchObject({ free: 420_000, daily: 35_000, later: '2026-11-16', nextPeriodCut: 8_300, best: 'tunda',
      now: { free: 170_000, limit: 14_100, risk: 'berisiko', runOut: '2026-11-01' }, chart: { start: 420_000, left: 170_000, end: -250_000 } })
  })
  it('kecil aman dibeli sekarang, lebih mahal dari kiriman disarankan batal', () => {
    expect(opt(20_000)).toMatchObject({ best: 'sekarang', now: { risk: 'aman', runOut: null } })
    expect(opt(2_000_000)).toMatchObject({ best: 'batal', affordable: false, now: { limit: 0, risk: 'berisiko', runOut: '2026-10-28' } })
  })
  it('uang bebas sudah habis: tidak ada pembelian yang aman', () => {
    expect(opt(1_000, { balance: 100_000 }).now.risk).toBe('berisiko')
  })
  it('stress test sama dengan frame Desktop 05', () => {
    expect(stressTest(base, { late: 3, cost: 117_000 })).toMatchObject({ limit: 20_200, free: 303_000, days: 15, lasts: 8, short: 222_000, risk: 'berisiko', incomeDate: '2026-11-12' })
    expect(stressTest(base, { late: 3, cost: 0 }).limit).toBe(28_000)
    expect(stressTest(base, { late: 0, cost: 0 })).toMatchObject({ limit: 35_000, lasts: 12, short: 0, risk: 'aman' })
    expect(stressTest(base, { late: 0, cost: 900_000 })).toMatchObject({ limit: 0, lasts: 0, risk: 'berisiko' })
  })
})

describe('tabungan', () => {
  const goal = (g: Partial<Goal>): Goal => ({ id: '1', kind: 'goal', name: 'x', target: 350_000, saved: 210_000, targetDate: '2026-12-20', createdOn: '2026-09-09', ...g })
  const plan = (goals: Goal[], share = 250_000) => planSavings({ goals, today: '2026-10-28', nextIncome: '2026-11-09', recurrenceDay: 9, share })
  it('rencana per kiriman sama dengan frame Desktop 07', () => {
    const p = plan([goal({ id: 'e', kind: 'emergency', target: 300_000, saved: 100_000, targetDate: null }), goal({}), goal({ id: '2', target: 450_000, saved: 150_000, targetDate: '2027-02-28', createdOn: '2026-07-01' })])
    expect(p.goals.map((g) => [g.pct, g.per, g.incomes, g.status])).toEqual([[60, 70_000, 2, 'ontrack'], [33, 80_000, 4, 'behind']])
    expect(p).toMatchObject({ goalsPer: 150_000, emergencyPer: 100_000, emergencyDone: '2026-12-09', total: 360_000 })
    expect(savingsShare(1_500_000, 'seimbang')).toBe(250_000)
    expect(bufferFor(34_000)).toBe(100_000)
  })
  it('target lewat, tanpa tanggal, dan tercapai', () => {
    expect(plan([goal({ targetDate: '2026-11-01' })]).goals[0]).toMatchObject({ incomes: 0, per: 140_000 })
    expect(plan([goal({ targetDate: null })]).goals[0]).toMatchObject({ per: 0, status: 'open' })
    expect(plan([goal({ saved: 400_000 })]).goals[0]).toMatchObject({ pct: 100, per: 0, status: 'done' })
    expect(plan([], 0)).toMatchObject({ emergency: null, emergencyPer: 0, emergencyDone: null })
  })
})

describe('mingguan', () => {
  const s = (day: string, category: Spend['category'], spent: number): Spend => ({ day, category, spent })
  const weeks = groupWeeks([s('2026-10-09', 'jajan', 48_000), s('2026-10-16', 'jajan', 54_000), s('2026-10-23', 'jajan', 78_000), s('2026-10-10', 'makan', 90_000), s('2026-10-28', 'makan', 5_000)], '2026-10-09', '2026-10-28')
  it('minggu mengikuti awal periode dan berhenti di hari ini', () => {
    expect(weeks.map((w) => [w.start, w.end, w.days, w.total])).toEqual([['2026-10-09', '2026-10-15', 7, 138_000], ['2026-10-16', '2026-10-22', 7, 54_000], ['2026-10-23', '2026-10-28', 6, 83_000]])
    expect(fastestRiser(weeks)).toBe('jajan')
    expect(risingStreak(weeks)).toEqual({ slug: 'jajan', values: [48_000, 54_000, 78_000] })
  })
  it('kebiasaan: hanya yang datanya cukup', () => {
    const h = buildHabits({ weeks, adaptive: null, small: 412_000, totalOut: 900_000 })
    expect(h.map((x) => x.title)).toEqual(['Jajan & ngopi naik 3 minggu berturut-turut', 'Pengeluaran kecil menumpuk'])
    expect(h[1].text).toContain('46%')
    expect(buildHabits({ weeks: [], adaptive: null, small: 0, totalOut: 0 })).toEqual([])
  })
  it('data kurang: diam', () => {
    expect(fastestRiser(weeks.slice(0, 1))).toBeNull()
    expect(risingStreak(weeks.slice(1))).toBeNull()
  })
})
