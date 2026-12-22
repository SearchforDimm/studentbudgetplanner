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
export const sourceInput = z.object({ kind: z.enum(['parents', 'scholarship', 'parttime']), amount, nextDate: day, recurring: z.boolean() })

export const setupInput = z.object({
  balances: z.object({ total: amountOrZero, cash: amountOrZero, bank: amountOrZero, ewallet: amountOrZero }),
  sources: z.array(sourceInput).min(1, 'Pilih sumber uangmu dulu').max(3),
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
