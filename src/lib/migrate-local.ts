import { readdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { PGlite } from '@electric-sql/pglite'

/** Terapkan migrasi Supabase ke database lokal. */
export async function migrateLocal(pg: PGlite, root = /*turbopackIgnore: true*/ process.cwd()) {
  await pg.exec('create table if not exists _migrations (name text primary key)')
  const done = new Set((await pg.query<{ name: string }>('select name from _migrations')).rows.map((r) => r.name))
  const dir = path.join(root, 'supabase', 'migrations')
  const files = [path.join(root, 'supabase', 'local', 'bootstrap.sql'), ...(await readdir(dir)).sort().map((f) => path.join(dir, f))]
  for (const file of files) {
    const name = path.basename(file)
    if (done.has(name)) continue
    const sql = await readFile(file, 'utf8')
    await pg.transaction(async (tx) => {
      await tx.exec(sql)
      await tx.query('insert into _migrations values ($1)', [name])
    })
  }
}
