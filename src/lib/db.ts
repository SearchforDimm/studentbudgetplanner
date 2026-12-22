import 'server-only'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'
import postgres from 'postgres'
import { migrateLocal } from './migrate-local'

/** Tanpa DATABASE_URL, app memakai Postgres lokal (PGlite) di folder .data. */
export const isLocal = !process.env.DATABASE_URL

export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>
export type Db = { tx<T>(fn: (q: Query) => Promise<T>): Promise<T> }

const g = globalThis as unknown as { __db?: Promise<Db> }

export const pgliteDb = (pg: PGlite): Db => ({
  tx: (fn) => pg.transaction((t) => fn(async (text, params) => (await t.query(text, params)).rows as never)) as never,
})

export const postgresDb = (url: string): Db => {
  // prepare: false karena transaction pooler Supabase tidak mendukung prepared statement.
  const sql = postgres(url, { prepare: false, max: 5 })
  return { tx: (fn) => sql.begin((t) => fn(async (text, params) => [...(await t.unsafe(text, params as never))] as never)) as never }
}

async function open(): Promise<Db> {
  if (process.env.DATABASE_URL) return postgresDb(process.env.DATABASE_URL)
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_LOCAL_BACKEND !== '1')
    throw new Error('DATABASE_URL belum diisi. Mode lokal tidak boleh dipakai di produksi.')
  const { PGlite } = await import('@electric-sql/pglite')
  const dir = path.join(/*turbopackIgnore: true*/ process.cwd(), process.env.LOCAL_DATA_DIR || '.data')
  await mkdir(dir, { recursive: true })
  const pg = await PGlite.create(path.join(dir, 'pg'))
  await migrateLocal(pg)
  return pgliteDb(pg)
}

export const db = () => (g.__db ??= open().catch((e) => { g.__db = undefined; throw e }))

/** Jalankan query sebagai pengguna: RLS Supabase berlaku di setiap query. */
export async function asUser<T>(userId: string, fn: (q: Query) => Promise<T>, on?: Db): Promise<T> {
  return (on ?? (await db())).tx(async (q) => {
    await q("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ sub: userId, role: 'authenticated' })])
    await q('set local role authenticated')
    return fn(q)
  })
}
