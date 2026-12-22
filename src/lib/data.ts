import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { requireUser } from './auth'
import { SLUGS, type Slug } from './categories'
import { today as clockToday } from './clock'
import { addDays, diffDays, type Day } from './date'
import { asUser, type Query } from './db'
import { adaptiveSuggestion } from './runway/adaptive'
import { allocateBudget, categoryUsage, type Limits, type Preset } from './runway/budget'
import { average, computeRunway, expandObligations, recentDailySpend, type Obligation, type RunwayInput } from './runway/runway'

export type Source = { id: string; kind: 'parents' | 'scholarship' | 'parttime'; amount: number; nextDate: Day; recurring: boolean; recurrenceDay: number }
export type AcademicEvent = { id: string; name: string; tag: 'academic' | 'organization'; startDate: Day; endDate: Day }
export type Tx = { id: string; type: 'expense' | 'income'; amount: number; category: Slug | null; day: Day; time: string; note: string; isObligation: boolean }
export type Period = { id: string; startDate: Day; endDate: Day; budgetTotal: number; preset: Preset; override: number | null; adaptiveRatio: number | null }

export const LOCAL_DAY = "(t.occurred_at at time zone 'Asia/Jakarta')::date"
const TX = `t.id::text, t.type, t.amount::float8 amount, t.category, ${LOCAL_DAY}::text "day",
  to_char(t.occurred_at at time zone 'Asia/Jakarta', 'HH24.MI') "time", t.note, t.obligation_due is not null "isObligation"`
const PERIOD = `id::text, start_date::text "startDate", end_date::text "endDate", budget_total::float8 "budgetTotal", split_preset preset,
  daily_limit_override::float8 "override", adaptive_ratio "adaptiveRatio"`

export async function loadObligations(q: Query) {
  return q<Obligation & { eventId: string | null }>(`select id::text, name, category, amount::float8 amount, due_date::text "dueDate", recurrence,
    recurrence_day::int "recurrenceDay", source, done, academic_event_id::text "eventId" from obligations order by due_date, name`)
}

export async function loadState(q: Query, today: Day, draft = false) {
  const [profile] = await q<{ name: string; busyDays: string; since: Day | null }>(
    `select display_name "name", busy_days::text "busyDays", (onboarded_at at time zone 'Asia/Jakarta')::date::text since from profiles`)
  if (!profile || (!profile.since && !draft)) return null
  const since = profile.since ?? today
  const [{ balance }] = await q<{ balance: number }>(`select (coalesce((select sum(opening_balance) from accounts), 0)
    + coalesce((select sum(case type when 'income' then amount else -amount end) from transactions where deleted_at is null), 0))::float8 balance`)
  const sources = await q<Source>(`select id::text, kind, amount::float8 amount, next_date::text "nextDate", recurring, recurrence_day::int "recurrenceDay"
    from income_sources order by next_date, amount desc`)
  const obligations = await loadObligations(q)
  const events = await q<AcademicEvent>(`select id::text, name, tag, start_date::text "startDate", end_date::text "endDate" from academic_events order by start_date`)
  const [period] = await q<Period>(`select ${PERIOD} from periods where start_date <= $1::date order by start_date desc limit 1`, [today])
  const spent = await q<{ category: Slug; spent: number; limit: number }>(
    'select category, spent::float8 spent, limit_amount::float8 "limit" from report_by_category($1::text::uuid)', [period.id])
  const days = await q<{ day: Day; spent: number; food: number }>(`select ${LOCAL_DAY}::text "day", sum(t.amount)::float8 spent,
    coalesce(sum(t.amount) filter (where t.category = 'makan'), 0)::float8 food from transactions t
    where t.deleted_at is null and t.type = 'expense' and t.obligation_due is null and ${LOCAL_DAY} >= $1::date group by 1`, [addDays(today, -28)])
  const todayTx = await q<Tx>(`select ${TX} from transactions t where t.deleted_at is null and t.type = 'expense' and t.obligation_due is null
    and ${LOCAL_DAY} = $1::date order by t.occurred_at`, [today])
  const [top] = await q<{ category: Slug }>(`select t.category from transactions t where t.deleted_at is null and t.type = 'expense' and t.obligation_due is null
    and ${LOCAL_DAY} > $1::date group by 1 order by sum(t.amount) desc limit 1`, [addDays(today, -7)])
  const [alerts] = await q<{ warn80: boolean; warn100: boolean }>('select warn_80 "warn80", warn_100 "warn100" from alert_settings')
  const [{ n }] = await q<{ n: number }>('select count(*)::int n from transactions where deleted_at is null')

  const busyDays = profile.busyDays.replace(/[{}]/g, '').split(',').filter(Boolean).map(Number)
  const next = sources[0]
  // Periode anggaran mengikuti sumber terbesar; daya tahan mengikuti sumber terdekat.
  const primary = sources.reduce((a, b) => (b.amount > a.amount ? b : a))
  const upcoming = expandObligations(obligations, next.nextDate)
  const byDay = new Map(days.map((d) => [d.day, d.spent]))
  const recent = recentDailySpend(byDay, today, since)
  const input: RunwayInput = {
    today, balance, nextIncomeDate: next.nextDate, spentToday: byDay.get(today) ?? 0,
    reserved: upcoming.reduce((s, o) => s + o.amount, 0),
    recentDailySpend: recent.length >= 3 ? recent : [], // satu-dua hari belum cukup disebut pola
    override: period.override,
    adaptive: period.adaptiveRatio ? { ratio: period.adaptiveRatio, busyDays } : null,
  }
  const runway = computeRunway(input)
  const dueInPeriod = expandObligations(obligations, addDays(period.endDate, 1))
  const usage = SLUGS.map((slug) => {
    const b = spent.find((x) => x.category === slug)
    const due = dueInPeriod.filter((o) => o.category === slug)
    return categoryUsage({ slug, spent: b?.spent ?? 0, limit: b?.limit ?? 0, reserved: due.reduce((s, o) => s + o.amount, 0), nextDue: due[0]?.due ?? null })
  })
  return {
    today, name: profile.name, busyDays, balance, sources, next, primary, obligations, events, upcoming, period, usage, input, runway, todayTx,
    alerts: alerts ?? { warn80: true, warn100: true },
    topCategory: top?.category ?? null,
    hasTransactions: n > 0,
    weekAvg: recent.length ? average(recent) : null,
    adaptive: adaptiveSuggestion({ today, nextIncomeDate: next.nextDate, freeMoney: runway.freeAtStart, busyDays, since, foodByDay: new Map(days.map((d) => [d.day, d.food])) }),
  }
}
export type State = NonNullable<Awaited<ReturnType<typeof loadState>>>

/** Data untuk semua halaman app; satu kali per request. */
export const getState = cache(async (): Promise<State> => {
  const user = await requireUser()
  return (await asUser(user.id, (q) => loadState(q, clockToday()))) ?? redirect('/onboarding/saldo')
})

export async function loadSetup(q: Query) {
  const [p] = await q<{ onboarded: boolean }>('select onboarded_at is not null onboarded from profiles')
  return p ?? null
}

/** Batas awal sebuah periode; tagihan wajib di dalamnya selalu muat. */
export function initialLimits(total: number, preset: Preset, obligations: Obligation[], until: Day): Limits {
  const min: Partial<Limits> = {}
  for (const o of expandObligations(obligations, until)) min[o.category] = (min[o.category] ?? 0) + o.amount
  return allocateBudget(total, preset, min)
}

export async function saveLimits(q: Query, userId: string, periodId: string, limits: Partial<Limits>) {
  await q(`insert into category_budgets (user_id, period_id, category, limit_amount)
    select $1::text::uuid, $2::text::uuid, key, value::bigint from jsonb_each_text($3::text::jsonb)
    on conflict (period_id, category) do update set limit_amount = excluded.limit_amount`, [userId, periodId, JSON.stringify(limits)])
}

export type HistoryFilter = { q?: string; category?: Slug; type?: 'expense' | 'income'; all?: boolean; limit: number }

export async function loadHistory(q: Query, period: Period, f: HistoryFilter) {
  const where = `t.deleted_at is null
    and ($1::text is null or t.note ilike '%' || $1::text || '%' or exists (select 1 from categories c where c.slug = t.category and c.name ilike '%' || $1::text || '%'))
    and ($2::text is null or t.category = $2::text)
    and ($3::text is null or t.type = $3::text)
    and ($4::boolean or ${LOCAL_DAY} >= $5::date)`
  const params = [f.q?.replace(/[\\%_]/g, '\\$&') || null, f.category ?? null, f.type ?? null, !!f.all, period.startDate]
  const items = await q<Tx & { dayTotal: number }>(`select * from (select ${TX}, t.occurred_at,
      sum(case t.type when 'income' then t.amount else -t.amount end) over (partition by ${LOCAL_DAY})::float8 "dayTotal"
    from transactions t where ${where}) x order by occurred_at desc, id limit $6::int`, [...params, f.limit + 1])
  return { items: items.slice(0, f.limit).map(({ dayTotal, ...t }) => ({ ...(t as Tx), dayTotal })), more: items.length > f.limit }
}

export async function loadReport(q: Query, today: Day, wanted?: string) {
  const periods = await q<Period>(`select ${PERIOD} from periods where start_date <= $1::date order by start_date desc`, [today])
  const at = Math.max(0, periods.findIndex((p) => p.id === wanted))
  const one = async (p: Period) => {
    const [sum] = await q<{ in: number; out: number }>('select total_in::float8 "in", total_out::float8 "out" from report_summary($1::text::uuid)', [p.id])
    const categories = await q<{ slug: Slug; spent: number; limit: number }>(
      'select category slug, spent::float8 spent, limit_amount::float8 "limit" from report_by_category($1::text::uuid) order by spent desc', [p.id])
    const daily = (await q<{ day: Day; spent: number }>('select "day"::text "day", spent::float8 spent from report_daily($1::text::uuid)', [p.id])).filter((d) => d.day <= today)
    return { period: p, totalIn: sum.in, totalOut: sum.out, categories, daily, days: Math.max(1, daily.length) }
  }
  const current = await one(periods[at])
  return { periods, current, previous: periods[at + 1] ? await one(periods[at + 1]) : null, isRunning: at === 0 }
}
export const periodDays = (p: Period) => diffDays(p.startDate, p.endDate) + 1
