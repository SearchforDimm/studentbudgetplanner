import { addMonths, diffDays, type Day } from '../date'
import { PRESETS, type Preset } from './budget'

export type Goal = { id: string; kind: 'emergency' | 'goal'; name: string; target: number; saved: number; targetDate: Day | null; createdOn: Day }
export type GoalPlan = Goal & { pct: number; per: number; incomes: number | null; status: 'done' | 'open' | 'ontrack' | 'behind' }

export const EMERGENCY_NAME = 'Dana darurat'
/** Cukup untuk 3 hari makan dan transport, dibulatkan ke puluhan ribu. */
export const bufferFor = (dailyEssentials: number) => Math.max(50_000, Math.round((dailyEssentials * 3) / 10_000) * 10_000)
/** Bagian tabungan dari satu kiriman menurut Kalkulator pembagian. */
export const savingsShare = (income: number, preset: Preset) => Math.round((income * (1 - PRESETS[preset].need - PRESETS[preset].want)) / 1000) * 1000

export function planSavings({ goals, today, nextIncome, recurrenceDay, share }: { goals: Goal[]; today: Day; nextIncome: Day; recurrenceDay: number; share: number }) {
  const incomesBy = (until: Day) => { let n = 0; while (addMonths(nextIncome, n, recurrenceDay) <= until) n++; return n }
  const plan = goals.map((g): GoalPlan => {
    const left = Math.max(0, g.target - g.saved)
    const incomes = g.targetDate ? incomesBy(g.targetDate) : null
    // Tanggalnya sebelum uang masuk berikutnya: sisanya harus ada sekaligus.
    const per = incomes === null || !left ? 0 : Math.min(left, Math.ceil(left / Math.max(1, incomes) / 10_000) * 10_000)
    const elapsed = g.targetDate ? diffDays(g.createdOn, today) / Math.max(1, diffDays(g.createdOn, g.targetDate)) : 0
    return { ...g, pct: Math.min(100, Math.floor((g.saved / g.target) * 100)), per, incomes,
      status: !left ? 'done' : !g.targetDate ? 'open' : g.saved / g.target >= elapsed ? 'ontrack' : 'behind' }
  })
  const list = plan.filter((g) => g.kind === 'goal'), emergency = plan.find((g) => g.kind === 'emergency') ?? null
  const goalsPer = list.reduce((s, g) => s + g.per, 0)
  const emergencyLeft = emergency ? Math.max(0, emergency.target - emergency.saved) : 0
  const emergencyPer = Math.min(emergencyLeft, Math.max(0, share - goalsPer))
  return { goals: list, emergency, goalsPer, emergencyPer, share, total: list.reduce((s, g) => s + g.saved, 0),
    emergencyDone: emergencyPer ? addMonths(nextIncome, Math.ceil(emergencyLeft / emergencyPer) - 1, recurrenceDay) : null }
}
export type SavingsPlan = ReturnType<typeof planSavings>
