import { z } from 'zod'
import { SLUGS } from './categories'
import { MAX_AMOUNT } from './format'

export const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal tidak valid').refine((d) => {
  const t = new Date(`${d}T00:00:00Z`)
  return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d
}, 'Tanggal tidak valid')
export const amount = z.number({ error: 'Isi nominalnya dulu' }).int().min(1, 'Isi nominalnya dulu').max(MAX_AMOUNT, 'Nominal terlalu besar')
export const amountOrZero = z.number().int().min(0).max(MAX_AMOUNT, 'Nominal terlalu besar')
export const id = z.uuid()
export const slug = z.enum(SLUGS)
export const recurrence = z.enum(['once', 'weekly', 'monthly'])
export const name80 = z.string().trim().min(1, 'Isi namanya dulu').max(80, 'Nama terlalu panjang')

export const email = z.string().trim().toLowerCase().pipe(z.email('Email tidak valid'))
export const password = z.string().min(8, 'Kata sandi minimal 8 karakter').max(72, 'Kata sandi maksimal 72 karakter')
export const displayName = z.string().trim().min(1, 'Isi nama panggilanmu').max(40, 'Nama terlalu panjang')

export const obligationInput = z.object({
  name: name80, category: slug, amount, dueDate: day, recurrence,
  source: z.enum(['routine', 'academic', 'organization', 'planned']),
})
export const eventInput = z.object({ name: name80, tag: z.enum(['academic', 'organization']), startDate: day, endDate: day })
  .refine((e) => e.endDate >= e.startDate, { error: 'Tanggal selesai harus setelah tanggal mulai', path: ['endDate'] })
export const sourceInput = z.object({ kind: z.enum(['parents', 'scholarship', 'parttime', 'other']), amount, nextDate: day, recurring: z.boolean() })

export const setupInput = z.object({
  balances: z.object({ total: amountOrZero, cash: amountOrZero, bank: amountOrZero, ewallet: amountOrZero }),
  sources: z.array(sourceInput).min(1, 'Pilih sumber uangmu dulu').max(4),
  obligations: z.array(obligationInput).max(50),
  events: z.array(z.object({ event: eventInput, costs: z.array(obligationInput).max(20) })).max(20),
}).refine((s) => new Set(s.sources.map((x) => x.kind)).size === s.sources.length, 'Sumber uang tidak boleh dobel')
export type SetupInput = z.infer<typeof setupInput>

export const transactionInput = z.object({
  type: z.enum(['expense', 'income']), amount, category: slug.nullable(), day,
  note: z.string().trim().max(120, 'Catatan terlalu panjang'),
}).refine((t) => (t.type === 'expense') === (t.category !== null), 'Pilih kategorinya dulu')
export type TransactionInput = z.infer<typeof transactionInput>
export type ObligationInput = z.infer<typeof obligationInput>
export type EventInput = z.infer<typeof eventInput>

export const goalInput = z.object({ name: name80, target: amount, targetDate: day.nullable(), already: amountOrZero })
export const wishInput = z.object({ name: name80, amount, category: slug, remindOn: day.nullable() })
const text80 = z.string().trim().max(80, 'Terlalu panjang')
export const profileInput = z.object({
  name: displayName, busyDays: z.array(z.number().int().min(0).max(6)).max(7), campus: text80, study: text80, residence: z.enum(['kos', 'ortu']).nullable(),
})
export const avatarInput = z.string().max(40_000, 'Fotonya terlalu besar').regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/, 'Fotonya tidak bisa dibaca').nullable()
export const alertsInput = z.object({ warn80: z.boolean(), warn100: z.boolean(), daily: z.boolean(), agenda: z.boolean(), weekly: z.boolean() })
export const feedbackInput = z.object({ kind: z.enum(['saran', 'masalah', 'lainnya']), message: z.string().trim().min(1, 'Tulis pesannya dulu').max(2000, 'Pesannya terlalu panjang') })
export type GoalInput = z.infer<typeof goalInput>
export type WishInput = z.infer<typeof wishInput>
export type ProfileInput = z.infer<typeof profileInput>
