import 'server-only'
import type { z } from 'zod'
import { categoryName, type Slug } from './categories'
import { now } from './clock'
import { addDays, dayOfMonth, jakartaDay, jakartaTime, nextOccurrence, type Day } from './date'
import type { Query } from './db'
import { initialLimits, loadGoals, loadObligations, loadState, saveLimits, type Alerts, type State } from './data'
import { rupiah } from './format'
import { EMERGENCY_NAME } from './runway/savings'
import { crossedThreshold, suggestMove, type Move, type Preset } from './runway/budget'
import type { Obligation } from './runway/runway'
import type { EventInput, GoalInput, ObligationInput, ProfileInput, SetupInput, sourceInput, TransactionInput, WishInput } from './schemas'

/** Pesan yang aman ditampilkan ke pengguna. */
export class UserError extends Error {}

type Ctx = { q: Query; userId: string; today: Day }
const mustState = async (c: Ctx) => {
  const s = await loadState(c.q, c.today)
  if (!s) throw new UserError('Selesaikan pengaturan awal dulu.')
  return s
}
const one = <T,>(rows: T[], message: string): T => {
  if (!rows[0]) throw new UserError(message)
  return rows[0]
}

export const track = (c: Ctx, name: string, seconds: number | null = null) =>
  c.q('insert into app_events (user_id, name, seconds) values ($1::text::uuid, $2, $3::int)', [c.userId, name, seconds])

// ---------- Onboarding ----------

const insertObligation = async (c: Ctx, o: ObligationInput, eventId: string | null = null) =>
  (await c.q<{ id: string }>(`insert into obligations (user_id, academic_event_id, name, category, amount, due_date, recurrence, recurrence_day, source)
    values ($1::text::uuid, $2::text::uuid, $3, $4, $5::bigint, $6::text::date, $7, $8::smallint, $9) returning id::text`,
    [c.userId, eventId, o.name, o.category, o.amount, o.dueDate, o.recurrence, dayOfMonth(o.dueDate), o.source]))[0].id

const insertEvent = async (c: Ctx, e: EventInput) =>
  (await c.q<{ id: string }>(`insert into academic_events (user_id, name, tag, start_date, end_date)
    values ($1::text::uuid, $2, $3, $4::text::date, $5::text::date) returning id::text`, [c.userId, e.name, e.tag, e.startDate, e.endDate]))[0].id

const assertFuture = (d: Day, today: Day) => { if (d <= today) throw new UserError('Tanggal uang masuk harus setelah hari ini.') }

/** Simpan jawaban onboarding. Boleh diulang ("Ubah data") sampai pengguna menekan "Mulai pakai". */
export async function saveSetup(c: Ctx, name: string, s: SetupInput) {
  const [p] = await c.q<{ done: boolean }>('select onboarded_at is not null done from profiles for update')
  if (p?.done) throw new UserError('Pengaturan awal sudah selesai. Ubah datanya lewat Profil.')
  s.sources.forEach((x) => assertFuture(x.nextDate, c.today))
  await c.q('insert into profiles (id, display_name) values ($1::text::uuid, $2) on conflict (id) do update set display_name = excluded.display_name', [c.userId, name])
  for (const t of ['accounts', 'income_sources', 'obligations', 'academic_events', 'periods']) await c.q(`delete from ${t}`)

  const { total, ...parts } = s.balances
  const detailed = parts.cash + parts.bank + parts.ewallet > 0
  for (const [kind, value] of Object.entries(detailed ? parts : { total }))
    await c.q('insert into accounts (user_id, kind, opening_balance) values ($1::text::uuid, $2, $3::bigint)', [c.userId, kind, value])
  for (const x of s.sources)
    await c.q(`insert into income_sources (user_id, kind, amount, next_date, recurring, recurrence_day)
      values ($1::text::uuid, $2, $3::bigint, $4::text::date, $5, $6::smallint)`, [c.userId, x.kind, x.amount, x.nextDate, x.recurring, dayOfMonth(x.nextDate)])
  for (const o of s.obligations) await insertObligation(c, o)
  for (const { event, costs } of s.events) {
    const eventId = await insertEvent(c, event)
    for (const o of costs) await insertObligation(c, o, eventId)
  }
  // Periode pertama dimulai di tengah jalan, jadi anggarannya adalah uang yang ada sekarang.
  const primary = s.sources.reduce((a, b) => (b.amount > a.amount ? b : a))
  const balance = detailed ? parts.cash + parts.bank + parts.ewallet : total
  await createPeriod(c, c.today, primary.nextDate, balance, 'seimbang')
}

async function createPeriod(c: Ctx, start: Day, until: Day, total: number, preset: Preset) {
  const limits = initialLimits(total, preset, await loadObligations(c.q), until)
  const [{ id }] = await c.q<{ id: string }>(`insert into periods (user_id, start_date, end_date, budget_total, split_preset)
    values ($1::text::uuid, $2::text::date, $3::text::date, $4::bigint, $5) returning id::text`, [c.userId, start, addDays(until, -1), total, preset])
  await saveLimits(c.q, c.userId, id, limits)
}

export async function finishSetup(c: Ctx) {
  one(await c.q('select 1 from periods limit 1'), 'Lengkapi datanya dulu.')
  await c.q('update profiles set onboarded_at = $1::text::timestamptz where onboarded_at is null', [now().toISOString()])
  await track(c, 'onboarding_completed')
}

// ---------- Transaksi ----------

/** Transaksi hari ini memakai jam sekarang; hari lain memakai tengah hari. */
const occurredAt = (d: Day) => `${d}T${d === jakartaDay(now()) ? jakartaTime(now()) : '12:00:00'}+07:00`

const checkDay = (d: Day, today: Day) => { if (d > today) throw new UserError('Tanggalnya belum lewat. Untuk biaya nanti, pakai Agenda Biaya.') }

export type Alert = { category: Slug; threshold: 80 | 100; pct: number; spent: number; limit: number; periodStart: Day; periodEnd: Day; move: Move | null }

async function checkAlert(c: Ctx, before: State, after: State, category: Slug): Promise<Alert | null> {
  const a = before.usage.find((u) => u.slug === category)!, b = after.usage.find((u) => u.slug === category)!
  const threshold = crossedThreshold(a.spent, b.spent, b.limit, after.alerts)
  if (!threshold) return null
  const fresh = await c.q(`insert into alert_events (user_id, category_budget_id, threshold)
    select $1::text::uuid, id, $4::smallint from category_budgets where period_id = $2::text::uuid and category = $3
    on conflict do nothing returning 1`, [c.userId, after.period.id, category, threshold])
  if (!fresh.length) return null
  return { category, threshold, pct: b.pct, spent: b.spent, limit: b.limit, periodStart: after.period.startDate, periodEnd: after.period.endDate, move: suggestMove(after.usage, category) }
}

export async function createTransaction(c: Ctx, t: TransactionInput, seconds: number | null) {
  checkDay(t.day, c.today)
  const before = await mustState(c)
  const [{ id }] = await c.q<{ id: string }>(`insert into transactions (user_id, type, amount, category, occurred_at, note)
    values ($1::text::uuid, $2, $3::bigint, $4, $5::text::timestamptz, $6) returning id::text`, [c.userId, t.type, t.amount, t.category, occurredAt(t.day), t.note])
  await track(c, 'transaction_created', seconds)
  const after = await mustState(c)
  return {
    id,
    title: t.note || (t.category ? categoryName(t.category) : 'Pemasukan'),
    isToday: t.type === 'expense' && t.day === c.today,
    remainingBefore: before.runway.remainingToday, remainingAfter: after.runway.remainingToday,
    limitToday: after.runway.safeDailyLimit, limitTomorrow: after.runway.daysToIncome > 1 ? after.runway.tomorrowLimit : null,
    balance: after.balance,
    alert: t.category ? await checkAlert(c, before, after, t.category) : null,
  }
}

export async function updateTransaction(c: Ctx, id: string, t: TransactionInput) {
  checkDay(t.day, c.today)
  one(await c.q(`update transactions t set type = $2, amount = $3::bigint, category = $4, note = $6,
      occurred_at = case when (t.occurred_at at time zone 'Asia/Jakarta')::date = $7::text::date then t.occurred_at else $5::text::timestamptz end
    where id = $1::text::uuid and deleted_at is null and (obligation_due is null or $2 = 'expense') returning 1`,
    [id, t.type, t.amount, t.category, occurredAt(t.day), t.note, t.day]), 'Transaksi tidak ditemukan.')
  await forgetStaleAlerts(c)
}

const advance = (c: Ctx, o: Obligation) => o.recurrence === 'once'
  ? c.q('update obligations set done = true where id = $1::text::uuid', [o.id])
  : c.q('update obligations set due_date = $2::text::date where id = $1::text::uuid', [o.id, nextOccurrence(o.dueDate, o.recurrence, o.recurrenceDay)])

export async function setTransactionDeleted(c: Ctx, id: string, deleted: boolean) {
  const t = one(await c.q<{ obligationId: string | null; due: Day | null }>(`update transactions set deleted_at = case when $2::boolean then now() end
    where id = $1::text::uuid and (deleted_at is null) = $2::boolean returning obligation_id::text "obligationId", obligation_due::text due`, [id, deleted]), 'Transaksi tidak ditemukan.')
  if (t.obligationId && t.due) {
    if (deleted) await c.q('update obligations set due_date = least(due_date, $2::text::date), done = false where id = $1::text::uuid', [t.obligationId, t.due])
    else {
      const o = (await loadObligations(c.q)).find((x) => x.id === t.obligationId)
      if (o && !o.done && o.dueDate === t.due) await advance(c, o)
    }
  }
  if (deleted) await forgetStaleAlerts(c)
}

/** Kalau pemakaian turun lagi di bawah ambang, peringatan boleh muncul lagi nanti. */
async function forgetStaleAlerts(c: Ctx) {
  const s = await loadState(c.q, c.today)
  for (const u of s?.usage ?? []) {
    await c.q(`delete from alert_events e using category_budgets b where b.id = e.category_budget_id and b.period_id = $1::text::uuid and b.category = $2 and e.threshold > $3::int`,
      [s!.period.id, u.slug, u.pct])
  }
}

// ---------- Agenda biaya ----------

export async function saveObligation(c: Ctx, o: ObligationInput, id: string | null, eventId: string | null) {
  if (!id) return insertObligation(c, o, eventId)
  one(await c.q(`update obligations set name = $2, category = $3, amount = $4::bigint, due_date = $5::text::date, recurrence = $6, recurrence_day = $7::smallint, done = false
    where id = $1::text::uuid returning 1`, [id, o.name, o.category, o.amount, o.dueDate, o.recurrence, dayOfMonth(o.dueDate)]), 'Biaya tidak ditemukan.')
  return id
}
export const deleteObligation = (c: Ctx, id: string) => c.q('delete from obligations where id = $1::text::uuid', [id])
export const saveEvent = (c: Ctx, e: EventInput) => insertEvent(c, e)
export const deleteEvent = (c: Ctx, id: string) => c.q('delete from academic_events where id = $1::text::uuid', [id])

const openObligation = async (c: Ctx, id: string, due: Day) => {
  const o = (await loadObligations(c.q)).find((x) => x.id === id && !x.done && x.dueDate === due)
  return one(o ? [o] : [], 'Biaya ini sudah diperbarui. Muat ulang halamannya.')
}
export async function payObligation(c: Ctx, id: string, due: Day) {
  const o = await openObligation(c, id, due)
  const [t] = await c.q<{ id: string }>(`insert into transactions (user_id, type, amount, category, occurred_at, note, obligation_id, obligation_due)
    values ($1::text::uuid, 'expense', $2::bigint, $3, $4::text::timestamptz, $5, $6::text::uuid, $7::text::date) returning id::text`,
    [c.userId, o.amount, o.category, occurredAt(c.today), o.name, o.id, due])
  await advance(c, o)
  return { id: t.id, name: o.name, amount: o.amount }
}
export const skipObligation = async (c: Ctx, id: string, due: Day) => { await advance(c, await openObligation(c, id, due)) }

// ---------- Anggaran ----------

export async function moveBudget(c: Ctx, from: Slug, to: Slug, amount: number) {
  const { period } = await mustState(c)
  const take = await c.q(`update category_budgets set limit_amount = limit_amount - $3::bigint where period_id = $1::text::uuid and category = $2 and limit_amount >= $3::bigint returning 1`, [period.id, from, amount])
  if (!take.length || from === to) throw new UserError('Anggaran asalnya tidak cukup.')
  one(await c.q(`update category_budgets set limit_amount = limit_amount + $3::bigint where period_id = $1::text::uuid and category = $2 returning 1`, [period.id, to, amount]), 'Kategori tujuan tidak ditemukan.')
}

export async function applyPreset(c: Ctx, preset: Preset, total: number) {
  const { period, obligations } = await mustState(c)
  await c.q('update periods set split_preset = $2, budget_total = $3::bigint where id = $1::text::uuid', [period.id, preset, total])
  await saveLimits(c.q, c.userId, period.id, initialLimits(total, preset, obligations, addDays(period.endDate, 1)))
}

export async function setLimit(c: Ctx, category: Slug, limit: number) {
  const { period } = await mustState(c)
  await saveLimits(c.q, c.userId, period.id, { [category]: limit })
}

export async function setDailyLimit(c: Ctx, on: boolean) {
  const { period, runway } = await mustState(c)
  if (on && runway.safeDailyLimit <= 0) throw new UserError('Belum ada batas yang bisa diterapkan.')
  await c.q('update periods set daily_limit_override = $2::bigint, adaptive_ratio = null where id = $1::text::uuid', [period.id, on ? runway.safeDailyLimit : null])
}

export async function setAdaptive(c: Ctx, on: boolean) {
  const { period, adaptive } = await mustState(c)
  if (on && !adaptive) throw new UserError('Datanya belum cukup untuk saran ini.')
  await c.q('update periods set adaptive_ratio = $2::float8, daily_limit_override = null where id = $1::text::uuid', [period.id, on ? adaptive!.ratio : null])
}

export const setAlerts = (c: Ctx, a: Alerts) => c.q(`insert into alert_settings (user_id, warn_80, warn_100, remind_daily, remind_agenda, weekly_summary)
  values ($1::text::uuid, $2, $3, $4, $5, $6) on conflict (user_id) do update set warn_80 = excluded.warn_80, warn_100 = excluded.warn_100,
    remind_daily = excluded.remind_daily, remind_agenda = excluded.remind_agenda, weekly_summary = excluded.weekly_summary`, [c.userId, a.warn80, a.warn100, a.daily, a.agenda, a.weekly])

// ---------- Tabungan & Nanti dulu ----------

const addMove = (c: Ctx, goalId: string, amount: number, fromBalance = true) =>
  c.q('insert into savings_moves (user_id, goal_id, amount, from_balance) values ($1::text::uuid, $2::text::uuid, $3::bigint, $4)', [c.userId, goalId, amount, fromBalance])

export async function saveGoal(c: Ctx, g: GoalInput, id: string | null) {
  if (id) {
    one(await c.q('update savings_goals set name = $2, target_amount = $3::bigint, target_date = $4::text::date where id = $1::text::uuid and not archived returning 1', [id, g.name, g.target, g.targetDate]), 'Target tidak ditemukan.')
    return
  }
  const [{ id: created }] = await c.q<{ id: string }>(`insert into savings_goals (user_id, kind, name, target_amount, target_date)
    values ($1::text::uuid, 'goal', $2, $3::bigint, $4::text::date) returning id::text`, [c.userId, g.name, g.target, g.targetDate])
  // Uang yang sudah terkumpul sebelumnya memang di luar saldo harian.
  if (g.already) await addMove(c, created, g.already, false)
}

/** Positif: saldo → tabungan. Negatif: tabungan → saldo. */
export async function moveSavings(c: Ctx, goalId: string, amount: number) {
  one(await c.q('select 1 from savings_goals where id = $1::text::uuid and not archived for update', [goalId]), 'Target tidak ditemukan.')
  if (amount > 0) {
    const { runway } = await mustState(c)
    if (amount > runway.freeMoney) throw new UserError(runway.freeMoney > 0 ? `Uang bebasmu tinggal ${rupiah(runway.freeMoney)}.` : 'Belum ada uang bebas yang bisa dipindahkan.')
  } else {
    const saved = (await loadGoals(c.q)).find((g) => g.id === goalId)?.saved ?? 0
    if (-amount > saved) throw new UserError(`Isinya tinggal ${rupiah(saved)}.`)
  }
  await addMove(c, goalId, amount)
}

/** Kunci buffer dari Stress Test ke dana darurat; dibuat kalau belum ada, dengan target tiga kalinya. */
export async function lockBuffer(c: Ctx, amount: number) {
  await c.q(`insert into savings_goals (user_id, kind, name, target_amount) values ($1::text::uuid, 'emergency', $2, $3::bigint)
    on conflict (user_id) where kind = 'emergency' and not archived do nothing`, [c.userId, EMERGENCY_NAME, amount * 3])
  await moveSavings(c, (await loadGoals(c.q)).find((g) => g.kind === 'emergency')!.id, amount)
}

/** Isinya kembali ke saldo; riwayat pindahannya disimpan supaya saldo tetap benar. */
export async function deleteGoal(c: Ctx, id: string) {
  const g = one((await loadGoals(c.q)).filter((x) => x.id === id && x.kind === 'goal'), 'Target tidak ditemukan.')
  if (g.saved > 0) await moveSavings(c, id, -g.saved)
  await c.q('update savings_goals set archived = true where id = $1::text::uuid', [id])
}

export const addWish = (c: Ctx, w: WishInput) => c.q('insert into wishes (user_id, name, amount, category, remind_on) values ($1::text::uuid, $2, $3::bigint, $4, $5::text::date)',
  [c.userId, w.name, w.amount, w.category, w.remindOn])
export const deleteWish = (c: Ctx, id: string) => c.q('delete from wishes where id = $1::text::uuid', [id])

// ---------- Uang masuk & profil ----------

/** Uang masuk sudah diterima: catat pemasukan, geser jadwal, dan buka periode baru kalau ini sumber utama. */
export async function receiveIncome(c: Ctx, sourceId: string, amount: number, nextDate: Day) {
  assertFuture(nextDate, c.today)
  const s = await mustState(c)
  const src = one(s.sources.filter((x) => x.id === sourceId), 'Sumber uang tidak ditemukan.')
  if (src.nextDate > c.today) throw new UserError('Uang masuk ini belum jatuh tempo.')
  await c.q(`insert into transactions (user_id, type, amount, occurred_at, note) values ($1::text::uuid, 'income', $2::bigint, $3::text::timestamptz, $4)`,
    [c.userId, amount, occurredAt(c.today), SOURCE_NAME[src.kind]])
  await moveSource(c, src.id, nextDate)
  if (src.id !== s.primary.id) return
  const start = src.nextDate > s.period.startDate ? src.nextDate : c.today
  if (start <= s.period.startDate) return
  await c.q('update periods set end_date = $2::text::date where id = $1::text::uuid', [s.period.id, addDays(start, -1)])
  await createPeriod(c, start, nextDate, amount, s.period.preset)
}
export const SOURCE_NAME = { parents: 'Kiriman orang tua', scholarship: 'Beasiswa', parttime: 'Kerja part-time', other: 'Sumber lain' } as const

const moveSource = (c: Ctx, id: string, d: Day) =>
  c.q('update income_sources set next_date = $2::text::date, recurrence_day = $3::smallint where id = $1::text::uuid', [id, d, dayOfMonth(d)])

export async function updateSource(c: Ctx, id: string, x: Omit<z.infer<typeof sourceInput>, 'kind'>) {
  assertFuture(x.nextDate, c.today)
  one(await c.q('update income_sources set amount = $2::bigint, recurring = $3 where id = $1::text::uuid returning 1', [id, x.amount, x.recurring]), 'Sumber uang tidak ditemukan.')
  await moveSource(c, id, x.nextDate)
  const s = await mustState(c)
  if (s.primary.id === id) await c.q('update periods set end_date = $2::text::date where id = $1::text::uuid', [s.period.id, addDays(x.nextDate, -1)])
}

export async function adjustBalance(c: Ctx, total: number) {
  const s = await mustState(c)
  await c.q(`insert into accounts (user_id, kind, opening_balance) values ($1::text::uuid, 'total', $2::bigint)
    on conflict (user_id, kind) do update set opening_balance = accounts.opening_balance + excluded.opening_balance`, [c.userId, total - s.balance])
}

export const updateProfile = (c: Ctx, p: ProfileInput) =>
  c.q('update profiles set display_name = $1, busy_days = $2::text::smallint[], campus = $3, study = $4, residence = $5', [p.name, `{${p.busyDays.join(',')}}`, p.campus, p.study, p.residence])
export const setAvatar = (c: Ctx, avatar: string | null) => c.q('update profiles set avatar = $1', [avatar])
export const sendFeedback = (c: Ctx, kind: string, message: string) => c.q('insert into feedback (user_id, kind, message) values ($1::text::uuid, $2, $3)', [c.userId, kind, message])
export const deleteAccount = (c: Ctx) => c.q('select public.delete_account()')
