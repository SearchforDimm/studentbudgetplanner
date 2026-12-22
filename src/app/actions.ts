'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { getUser, type User } from '@/lib/auth'
import { today } from '@/lib/clock'
import { asUser, type Query } from '@/lib/db'
import type { Day } from '@/lib/date'
import * as m from '@/lib/mutations'
import { amount, amountOrZero, day, displayName, eventInput, id, obligationInput, setupInput, slug, sourceInput, transactionInput } from '@/lib/schemas'

export type Result<T = void> = { ok: true; data: T } | { ok: false; error: string }

/** Validasi, ambil pengguna dari sesi, jalankan dalam satu transaksi DB, lalu segarkan halaman. */
async function run<I, T>(schema: z.ZodType<I>, input: unknown, fn: (c: { q: Query; userId: string; today: Day; user: User }, i: I) => Promise<T>): Promise<Result<T>> {
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  const user = await getUser()
  if (!user) return { ok: false, error: 'Sesimu habis. Masuk lagi dulu.' }
  try {
    const data = await asUser(user.id, (q) => fn({ q, userId: user.id, today: today(), user }, parsed.data))
    revalidatePath('/', 'layout')
    return { ok: true, data }
  } catch (e) {
    if (e instanceof m.UserError) return { ok: false, error: e.message }
    console.error(e)
    return { ok: false, error: 'Gagal menyimpan. Coba lagi sebentar.' }
  }
}
const none = async (p: Promise<unknown>) => { await p }

export const trackStart = async () => run(z.undefined(), undefined, (c) => none(m.track(c, 'onboarding_started')))
export const saveSetup = async (input: unknown) => run(setupInput, input, (c, s) => m.saveSetup(c, (c.user.name ?? c.user.email.split('@')[0]).slice(0, 40) || 'Kamu', s))
export const finishSetup = async () => run(z.undefined(), undefined, (c) => m.finishSetup(c))

export const createTransaction = async (input: unknown, seconds: unknown) =>
  run(z.object({ t: transactionInput, s: z.number().int().min(0).max(3600).nullable().catch(null) }), { t: input, s: seconds }, (c, i) => m.createTransaction(c, i.t, i.s))
export const updateTransaction = async (txId: unknown, input: unknown) => run(z.object({ id, t: transactionInput }), { id: txId, t: input }, (c, i) => m.updateTransaction(c, i.id, i.t))
export const setTransactionDeleted = async (txId: unknown, deleted: unknown) =>
  run(z.object({ id, deleted: z.boolean() }), { id: txId, deleted }, (c, i) => m.setTransactionDeleted(c, i.id, i.deleted))

export const saveObligation = async (input: unknown, obligationId: unknown = null, eventId: unknown = null) =>
  run(z.object({ o: obligationInput, id: id.nullable(), eventId: id.nullable() }), { o: input, id: obligationId, eventId }, (c, i) => none(m.saveObligation(c, i.o, i.id, i.eventId)))
export const deleteObligation = async (input: unknown) => run(id, input, (c, i) => none(m.deleteObligation(c, i)))
export const saveEvent = async (input: unknown) => run(eventInput, input, (c, e) => none(m.saveEvent(c, e)))
export const deleteEvent = async (input: unknown) => run(id, input, (c, i) => none(m.deleteEvent(c, i)))
const dueRef = z.object({ id, due: day })
export const payObligation = async (oid: unknown, due: unknown) => run(dueRef, { id: oid, due }, (c, i) => m.payObligation(c, i.id, i.due))
export const skipObligation = async (oid: unknown, due: unknown) => run(dueRef, { id: oid, due }, (c, i) => m.skipObligation(c, i.id, i.due))

export const moveBudget = async (from: unknown, to: unknown, value: unknown) => run(z.object({ from: slug, to: slug, amount }), { from, to, amount: value }, (c, i) => m.moveBudget(c, i.from, i.to, i.amount))
export const applyPreset = async (preset: unknown, total: unknown) =>
  run(z.object({ preset: z.enum(['hemat', 'seimbang', 'fleksibel']), total: amount }), { preset, total }, (c, i) => m.applyPreset(c, i.preset, i.total))
export const setLimit = async (category: unknown, limit: unknown) => run(z.object({ category: slug, limit: amountOrZero }), { category, limit }, (c, i) => m.setLimit(c, i.category, i.limit))
export const setDailyLimit = async (on: unknown) => run(z.boolean(), on, (c, i) => m.setDailyLimit(c, i))
export const setAdaptive = async (on: unknown) => run(z.boolean(), on, (c, i) => m.setAdaptive(c, i))
export const setAlerts = async (warn80: unknown, warn100: unknown) => run(z.object({ a: z.boolean(), b: z.boolean() }), { a: warn80, b: warn100 }, (c, i) => none(m.setAlerts(c, i.a, i.b)))

export const receiveIncome = async (sourceId: unknown, value: unknown, nextDate: unknown) =>
  run(z.object({ id, amount, nextDate: day }), { id: sourceId, amount: value, nextDate }, (c, i) => m.receiveIncome(c, i.id, i.amount, i.nextDate))
export const updateSource = async (sourceId: unknown, input: unknown) =>
  run(z.object({ id, x: sourceInput.omit({ kind: true }) }), { id: sourceId, x: input }, (c, i) => m.updateSource(c, i.id, i.x))
export const adjustBalance = async (total: unknown) => run(amountOrZero, total, (c, i) => m.adjustBalance(c, i))
export const updateProfile = async (name: unknown, busyDays: unknown) =>
  run(z.object({ name: displayName, busyDays: z.array(z.number().int().min(0).max(6)).max(7) }), { name, busyDays }, (c, i) => none(m.updateProfile(c, i.name, i.busyDays)))
