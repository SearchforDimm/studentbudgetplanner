import { addDays, diffDays, weekday, type Day } from '../date'
import { splitAdaptive } from './runway'

/** Bandingkan belanja makan di hari kuliah penuh dan hari ringan selama 4 minggu terakhir. */
export function adaptiveSuggestion(i: {
  today: Day; nextIncomeDate: Day; freeMoney: number; busyDays: number[]; since: Day; foodByDay: Map<Day, number>
}) {
  const days = Math.min(28, diffDays(i.since, i.today))
  const daysLeft = Math.max(1, diffDays(i.today, i.nextIncomeDate))
  if (days < 14 || i.freeMoney <= 0) return null
  const sum = { busy: 0, light: 0 }, n = { busy: 0, light: 0 }
  for (let k = 1; k <= days; k++) {
    const d = addDays(i.today, -k)
    const key = i.busyDays.includes(weekday(d)) ? 'busy' : 'light'
    sum[key] += i.foodByDay.get(d) ?? 0
    n[key]++
  }
  if (!n.busy || !n.light || !sum.light) return null
  const ratio = sum.busy / n.busy / (sum.light / n.light)
  const thousands = (v: number) => Math.round(v / 1000) * 1000
  const busyAvg = thousands(sum.busy / n.busy), lightAvg = thousands(sum.light / n.light)
  if (ratio < 1.2) return null
  const split = splitAdaptive(i.freeMoney, i.today, daysLeft, { ratio, busyDays: i.busyDays })
  return split.busyCount && split.lightCount ? { ratio, busyAvg, lightAvg, daysLeft, ...split } : null
}
export type AdaptiveSuggestion = NonNullable<ReturnType<typeof adaptiveSuggestion>>
