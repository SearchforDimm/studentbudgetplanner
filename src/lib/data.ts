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
import type { Goal } from './runway/savings'
import { fastestRiser, groupWeeks, type Spend } from './runway/weeks'
import { average, computeRunway, expandObligations, recentDailySpend, type Obligation, type RunwayInput } from './runway/runway'

export type Source = { id: string; kind: 'parents' | 'scholarship' | 'parttime' | 'other'; amount: number; nextDate: Day; recurring: boolean; recurrenceDay: number }
export type AcademicEvent = { id: string; name: string; tag: 'academic' | 'organization'; startDate: Day; endDate: Day }
export type Tx = { id: string; type: 'expense' | 'income'; amount: number; category: Slug | null; day: Day; time: string; note: string; isObligation: boolean }
export type Period = { id: string; startDate: Day; endDate: Day; budgetTotal: number; preset: Preset; override: number | null; adaptiveRatio: number | null }

export const LOCAL_DAY = "(t.occurred_at at time zone 'Asia/Jakarta')::date"
const TX = `t.id::text, t.type, t.amount::float8 amount, t.category, ${LOCAL_DAY}::text "day",
  to_char(t.occurred_at at time zone 'Asia/Jakarta', 'HH24.MI') "time", t.note, t.obligation_due is not null "isObligation"`
const PERIOD = `id::text, start_date::text "startDate", end_date::text "endDate", budget_total::float8 "budgetTotal", split_preset preset,
  daily_limit_override::float8 "override", adaptive_ratio "adaptiveRatio"`

export type Profile = { name: string; campus: string; study: string; residence: 'kos' | 'ortu' | null; avatar: string | null }
export type Alerts = { warn80: boolean; warn100: boolean; daily: boolean; agenda: boolean; weekly: boolean }
export type Wish = { id: string; name: string; amount: number; category: Slug; remindOn: Day | null }

function sumByDay(spend: Spend[]) {
  const m = new Map<Day, number>()
  for (const x of spend) m.set(x.day, (m.get(x.day) ?? 0) + x.spent)
  return m
}

export async function loadObligations(q: Query) {
  return q<Obligation & { eventId: string | null }>(`select id::text, name, category, amount::float8 amount, due_date::text "dueDate", recurrence,
    recurrence_day::int "recurrenceDay", source, done, academic_event_id::text "eventId" from obligations order by due_date, name`)
}

export async function loadState(q: Query, today: Day, draft = false) {
  const [profile] = await q<Profile & { busyDays: string; since: Day | null }>(
    `select display_name "name", campus, study, residence, avatar, busy_days::text "busyDays", (onboarded_at at time zone 'Asia/Jakarta')::date::text since from profiles`)
  if (!profile || (!profile.since && !draft)) return null
  const since = profile.since ?? today
  const [{ balance }] = await q<{ balance: number }>(`select (coalesce((select sum(opening_balance) from accounts), 0)
    + coalesce((select sum(case type when 'income' then amount else -amount end) from transactions where deleted_at is null), 0)
    - coalesce((select sum(amount) from savings_moves where from_balance), 0))::float8 balance`)
  const sources = await q<Source>(`select id::text, kind, amount::float8 amount, next_date::text "nextDate", recurring, recurrence_day::int "recurrenceDay"
    from income_sources order by next_date, amount desc`)
  const obligations = await loadObligations(q)
  const events = await q<AcademicEvent>(`select id::text, name, tag, start_date::text "startDate", end_date::text "endDate" from academic_events order by start_date`)
  const [period] = await q<Period>(`select ${PERIOD} from periods where start_date <= $1::date order by start_date desc limit 1`, [today])
  const spent = await q<{ category: Slug; spent: number; limit: number }>(
    'select category, spent::float8 spent, limit_amount::float8 "limit" from report_by_category($1::text::uuid)', [period.id])
  const from28 = addDays(today, -28)
  const spend = await q<Spend>(`select ${LOCAL_DAY}::text "day", t.category, sum(t.amount)::float8 spent from transactions t
    where t.deleted_at is null and t.type = 'expense' and t.obligation_due is null and ${LOCAL_DAY} >= $1::date group by 1, 2`, [from28 < period.startDate ? from28 : period.startDate])
  const todayTx = await q<Tx>(`select ${TX} from transactions t where t.deleted_at is null and t.type = 'expense' and t.obligation_due is null
    and ${LOCAL_DAY} = $1::date order by t.occurred_at`, [today])
  const [alerts] = await q<Alerts>(`select warn_80 "warn80", warn_100 "warn100", remind_daily "daily", remind_agenda "agenda", weekly_summary "weekly" from alert_settings`)
  const [{ n }] = await q<{ n: number }>('select count(*)::int n from transactions where deleted_at is null')

  const busyDays = profile.busyDays.replace(/[{}]/g, '').split(',').filter(Boolean).map(Number)
  const next = sources[0]
  // Periode anggaran mengikuti sumber terbesar; daya tahan mengikuti sumber terdekat.
  const primary = sources.reduce((a, b) => (b.amount > a.amount ? b : a))
  const upcoming = expandObligations(obligations, next.nextDate)
  const byDay = sumByDay(spend)
  const week = spend.filter((x) => x.day > addDays(today, -7))
  const topCategory = SLUGS.map((slug) => ({ slug, n: week.reduce((a, x) => a + (x.category === slug ? x.spent : 0), 0) })).sort((a, b) => b.n - a.n)[0]
  const weeks = groupWeeks(spend, period.startDate, today)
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
    today, name: profile.name, profile: { name: profile.name, campus: profile.campus, study: profile.study, residence: profile.residence, avatar: profile.avatar }, busyDays, balance, sources, next, primary, obligations, events, upcoming, period, usage, input, runway, todayTx,
    spend, weeks, riser: fastestRiser(weeks),
    alerts: alerts ?? { warn80: true, warn100: true, daily: true, agenda: true, weekly: false },
    topCategory: topCategory.n ? topCategory.slug : null,
    hasTransactions: n > 0,
    weekAvg: recent.length ? average(recent) : null,
    adaptive: adaptiveSuggestion({ today, nextIncomeDate: next.nextDate, freeMoney: runway.freeAtStart, busyDays, since, foodByDay: sumByDay(spend.filter((x) => x.category === 'makan')) }),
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

export const loadGoals = (q: Query) => q<Goal>(`select g.id::text, g.kind, g.name, g.target_amount::float8 target, g.target_date::text "targetDate",
    (g.created_at at time zone 'Asia/Jakarta')::date::text "createdOn", coalesce(sum(m.amount), 0)::float8 saved
  from savings_goals g left join savings_moves m on m.goal_id = g.id where not g.archived group by g.id order by g.target_date nulls last, g.created_at`)
export const loadWishes = (q: Query) => q<Wish>(`select id::text, name, amount::float8 amount, category, remind_on::text "remindOn" from wishes order by remind_on nulls last, created_at desc`)

const SMALL = 20_000
/** Semua fakta laporan untuk rentang tanggal mana pun, dari satu query. `share` memotong batas untuk rentang yang lebih pendek dari periodenya. */
async function rangeFacts(q: Query, start: Day, end: Day, budgets: Period[], share = 1) {
  const rows = await q<{ day: Day; type: 'expense' | 'income'; category: Slug | null; total: number; daily: number; small: number }>(`select ${LOCAL_DAY}::text "day", t.type, t.category,
      sum(t.amount)::float8 total, coalesce(sum(t.amount) filter (where t.obligation_due is null), 0)::float8 daily, coalesce(sum(t.amount) filter (where t.amount < ${SMALL}), 0)::float8 small
    from transactions t where t.deleted_at is null and ${LOCAL_DAY} between $1::date and $2::date group by 1, 2, 3`, [start, end])
  const limits = await q<{ slug: Slug; limit: number }>(`select category slug, sum(limit_amount)::float8 "limit" from category_budgets
    where period_id = any (string_to_array($1::text, ',')::uuid[]) group by 1`, [budgets.map((p) => p.id).join(',')])
  const out = rows.filter((x) => x.type === 'expense'), sum = (list: typeof rows, k: 'total' | 'small') => list.reduce((a, x) => a + x[k], 0)
  const spend: Spend[] = out.map((x) => ({ day: x.day, category: x.category!, spent: x.daily }))
  const byDay = sumByDay(spend), days = diffDays(start, end) + 1
  return {
    start, end, days, spend, totalIn: sum(rows.filter((x) => x.type === 'income'), 'total'), totalOut: sum(out, 'total'), small: sum(out, 'small'),
    budget: Math.round((budgets.reduce((a, p) => a + p.budgetTotal, 0) * share) / 1000) * 1000,
    categories: SLUGS.map((slug) => ({ slug, spent: sum(out.filter((x) => x.category === slug), 'total'), limit: Math.round(((limits.find((l) => l.slug === slug)?.limit ?? 0) * share) / 1000) * 1000 })).sort((a, b) => b.spent - a.spent),
    daily: Array.from({ length: days }, (_, i) => { const d = addDays(start, i); return { day: d, spent: byDay.get(d) ?? 0 } }),
  }
}

export type Range = 'minggu' | 'periode' | '3bulan'
export async function loadReport(q: Query, today: Day, wanted?: string, range: Range = 'periode') {
  const periods = await q<Period>(`select ${PERIOD} from periods where start_date <= $1::date order by start_date desc`, [today])
  const at = range === 'periode' ? Math.max(0, periods.findIndex((p) => p.id === wanted)) : 0
  const p = periods[at], end = p.endDate < today ? p.endDate : today
  const base = { periods, period: p, isRunning: at === 0 }
  if (range === 'minggu') {
    const start = addDays(p.startDate, Math.floor(diffDays(p.startDate, end) / 7) * 7), share = Math.min(1, 7 / periodDays(p))
    return { ...base, current: await rangeFacts(q, start, end, [p], share), previous: start > p.startDate ? await rangeFacts(q, addDays(start, -7), addDays(start, -1), [p], share) : null }
  }
  if (range === '3bulan') {
    const list = periods.slice(0, 3)
    return { ...base, current: await rangeFacts(q, list.at(-1)!.startDate, end, list), previous: null }
  }
  const prev = periods[at + 1]
  return { ...base, current: await rangeFacts(q, p.startDate, end, [p]), previous: prev ? await rangeFacts(q, prev.startDate, prev.endDate, [prev]) : null }
}
export const periodDays = (p: Period) => diffDays(p.startDate, p.endDate) + 1

export const loadExport = (q: Query, from: Day | null, to: Day | null) => q<Tx>(`select ${TX} from transactions t where t.deleted_at is null
  and ($1::text is null or ${LOCAL_DAY} >= $1::text::date) and ($2::text is null or ${LOCAL_DAY} <= $2::text::date) order by t.occurred_at`, [from, to])
