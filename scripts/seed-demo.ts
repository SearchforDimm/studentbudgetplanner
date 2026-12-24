/** Isi database lokal dengan skenario frame 08–13 (28 Okt 2026). Matikan server dulu, lalu: npm run seed:demo */
import { randomBytes, scryptSync } from 'node:crypto'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import { addDays, weekday } from '../src/lib/date'
import { migrateLocal } from '../src/lib/migrate-local'

const EMAIL = 'raka@mahasiswa.test', PASSWORD = 'demo-lokal-123'
type T = [day: string, time: string, category: string, thousands: number, note: string]
const okt = (d: number) => `2026-10-${String(d).padStart(2, '0')}`

const tx: T[] = [
  [okt(28), '12:10', 'makan', 18, 'Makan siang kantin'], [okt(28), '09:40', 'fotokopi', 4, 'Fotokopi materi'],
  [okt(27), '19:20', 'makan', 25, 'Makan malam'], [okt(27), '15:05', 'jajan', 18, 'Es kopi susu'], [okt(27), '07:30', 'transport', 13, 'Ojek ke kampus'],
  [okt(26), '20:15', 'pribadi', 27, 'Sabun & sampo'], [okt(26), '12:30', 'makan', 22, 'Nasi padang'], [okt(26), '21:40', 'jajan', 12, 'Martabak'],
  [okt(24), '20:00', 'jajan', 30, 'Nongkrong'], [okt(23), '16:00', 'jajan', 20, 'Kopi'], [okt(22), '19:00', 'pribadi', 60, 'Belanja bulanan'],
  [okt(21), '07:30', 'transport', 13, 'Ojek ke kampus'], [okt(25), '10:00', 'transport', 13, 'Ojek'], [okt(20), '13:00', 'fotokopi', 14, 'Cetak laporan'],
  [okt(19), '07:30', 'transport', 13, 'Ojek ke kampus'], [okt(18), '16:00', 'jajan', 15, 'Boba'], [okt(17), '15:00', 'lainnya', 45, 'Kado teman'],
  [okt(16), '19:00', 'jajan', 22, 'Kopi & roti'], [okt(15), '07:30', 'transport', 13, 'Ojek ke kampus'], [okt(15), '10:00', 'fotokopi', 12, 'Fotokopi modul'],
  [okt(14), '16:00', 'jajan', 18, 'Es kopi susu'], [okt(13), '07:30', 'transport', 12, 'Angkot'], [okt(13), '10:00', 'fotokopi', 15, 'Cetak tugas'],
  [okt(12), '07:30', 'transport', 13, 'Ojek ke kampus'], [okt(11), '16:00', 'jajan', 20, 'Dessert'], [okt(10), '18:00', 'pribadi', 48, 'Skincare'], [okt(9), '19:00', 'jajan', 25, 'Traktir teman'],
]
const busy = (d: string) => [1, 2, 3, 4].includes(weekday(d))
const light = [16, 16, 16, 16, 16, 15, 15, 15, 15]
for (let d = okt(9); d <= okt(25); d = addDays(d, 1)) tx.push([d, '12:15', 'makan', busy(d) ? 25 : light.shift()!, 'Makan'])
// Periode sebelumnya, untuk Laporan dan Adaptive Budget.
let i = 0
for (let d = '2026-09-09'; d <= '2026-10-08'; d = addDays(d, 1), i++) {
  tx.push([d, '12:15', 'makan', busy(d) ? 28 : 18, 'Makan'])
  if (i % 3 === 0) tx.push([d, '16:00', 'jajan', 25, 'Kopi'])
  if (busy(d)) tx.push([d, '07:30', 'transport', 13, 'Ojek ke kampus'])
  if (i % 10 === 4) tx.push([d, '18:00', 'pribadi', 55, 'Belanja'])
}

const dir = path.join(process.cwd(), process.env.LOCAL_DATA_DIR || '.data')
await mkdir(dir, { recursive: true })
const pg = await PGlite.create(path.join(dir, 'pg'))
await migrateLocal(pg)
await pg.transaction(async (db) => {
  await db.query('delete from auth.users where email = $1', [EMAIL])
  const salt = randomBytes(16).toString('hex')
  const { rows: [{ id }] } = await db.query<{ id: string }>(`insert into auth.users (email, encrypted_password, raw_user_meta_data) values ($1, $2, '{"name":"Raka"}') returning id::text`,
    [EMAIL, `${salt}:${scryptSync(PASSWORD, salt, 32).toString('hex')}`])
  const income = 1_500_000, laundry = 60_000
  const out = tx.reduce((s, t) => s + t[3] * 1000, 0) + laundry
  await db.query(`insert into profiles (id, display_name, campus, study, residence, onboarded_at) values ($1, 'Raka', 'UNJ', 'PTIK', 'kos', '2026-09-09T08:00+07')`, [id])
  await db.query(`insert into accounts (user_id, kind, opening_balance) values ($1, 'total', $2)`, [id, 578_000 + out - income])
  await db.query(`insert into income_sources (user_id, kind, amount, next_date, recurring, recurrence_day) values ($1, 'parents', $2, '2026-11-09', true, 9)`, [id, income])
  await db.query(`insert into transactions (user_id, type, amount, occurred_at, note) values ($1, 'income', $2, '2026-10-09T08:00+07', 'Kiriman orang tua')`, [id, income])
  for (const [day, time, category, k, note] of tx)
    await db.query(`insert into transactions (user_id, type, amount, category, occurred_at, note) values ($1, 'expense', $2, $3, $4, $5)`, [id, k * 1000, category, `${day}T${time}:00+07:00`, note])

  const { rows: [ev] } = await db.query<{ id: string }>(`insert into academic_events (user_id, name, tag, start_date, end_date) values ($1, 'UTS Ganjil', 'academic', '2026-11-02', '2026-11-06') returning id::text`, [id])
  const ob = (name: string, cat: string, amount: number, due: string, rec: string, source: string, event: string | null = null) =>
    db.query<{ id: string }>(`insert into obligations (user_id, name, category, amount, due_date, recurrence, recurrence_day, source, academic_event_id) values ($1, $2, $3, $4, $5, $6, $7, $8, $9) returning id::text`,
      [id, name, cat, amount, due, rec, Number(due.slice(8)), source, event])
  const { rows: [l] } = await ob('Laundry bulanan', 'laundry', laundry, '2026-11-01', 'monthly', 'routine')
  await ob('Transport tambahan', 'transport', 25_000, '2026-10-31', 'weekly', 'routine')
  await ob('Cetak tugas UTS', 'fotokopi', 40_000, '2026-11-03', 'once', 'academic', ev.id)
  await ob('Iuran himpunan', 'iuran', 30_000, '2026-11-06', 'once', 'organization')
  await db.query(`insert into transactions (user_id, type, amount, category, occurred_at, note, obligation_id, obligation_due) values ($1, 'expense', $2, 'laundry', '2026-10-01T10:00+07', 'Laundry bulanan', $3, '2026-10-01')`, [id, laundry, l.id])

  // Uang di tabungan sudah terpisah sejak awal, jadi saldo harian tetap Rp578.000.
  for (const [kind, name, target, date, saved] of [['emergency', 'Dana darurat', 300, null, 100], ['goal', 'Tiket pulang kampung', 350, '2026-12-20', 210], ['goal', 'Servis laptop', 450, '2027-02-28', 150]] as const) {
    const { rows: [g] } = await db.query<{ id: string }>(`insert into savings_goals (user_id, kind, name, target_amount, target_date, created_at) values ($1, $2, $3, $4, $5, '2026-09-09T08:00+07') returning id::text`, [id, kind, name, target * 1000, date])
    await db.query('insert into savings_moves (user_id, goal_id, amount, from_balance) values ($1, $2, $3, false)', [id, g.id, saved * 1000])
  }
  for (const [name, amount, category, remind] of [['Sepatu sneakers', 250, 'pribadi', '2026-11-16'], ['Langganan musik', 55, 'lainnya', null], ['Nongkrong ulang tahun teman', 80, 'jajan', null]] as const)
    await db.query('insert into wishes (user_id, name, amount, category, remind_on) values ($1, $2, $3, $4, $5)', [id, name, amount * 1000, category, remind])

  const limits = { makan: 500, jajan: 200, pribadi: 180, transport: 150, fotokopi: 45, laundry: 60, iuran: 30, lainnya: 85 }
  for (const [start, end] of [['2026-09-09', '2026-10-08'], ['2026-10-09', '2026-11-08']]) {
    const { rows: [p] } = await db.query<{ id: string }>('insert into periods (user_id, start_date, end_date, budget_total) values ($1, $2, $3, $4) returning id::text', [id, start, end, income])
    for (const [c, k] of Object.entries(limits)) await db.query('insert into category_budgets (user_id, period_id, category, limit_amount) values ($1, $2, $3, $4)', [id, p.id, c, k * 1000])
  }
})
await pg.close()
console.log(`Demo siap. Jalankan dengan FAKE_TODAY=2026-10-28, masuk sebagai ${EMAIL} / ${PASSWORD}`)
