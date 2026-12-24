import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { today } from '@/lib/clock'
import { addDays, addMonths, type Day } from '@/lib/date'
import { loadExport, loadGoals, loadHistory, loadReport, loadState, loadWishes } from '@/lib/data'
import { asUser, pgliteDb, postgresDb, type Db, type Query } from '@/lib/db'
import { migrateLocal } from '@/lib/migrate-local'
import * as m from '@/lib/mutations'
import type { SetupInput } from '@/lib/schemas'



// Skenario onboarding frame 02–06.
const setup: SetupInput = {
  balances: { total: 0, cash: 150_000, bank: 300_000, ewallet: 150_000 },
  sources: [{ kind: 'parents', amount: 1_500_000, nextDate: '2026-11-09', recurring: true }],
  obligations: [
    { name: 'Laundry bulanan', category: 'laundry', amount: 60_000, dueDate: '2026-11-01', recurrence: 'monthly', source: 'routine' },
    { name: 'Transport tambahan', category: 'transport', amount: 25_000, dueDate: '2026-10-31', recurrence: 'weekly', source: 'routine' },
    { name: 'Iuran himpunan', category: 'iuran', amount: 30_000, dueDate: '2026-11-06', recurrence: 'once', source: 'organization' },
  ],
  events: [{
    event: { name: 'UTS Ganjil', tag: 'academic', startDate: '2026-11-02', endDate: '2026-11-06' },
    costs: [{ name: 'Cetak tugas', category: 'fotokopi', amount: 40_000, dueDate: '2026-11-03', recurrence: 'once', source: 'academic' }],
  }],
}

// Driver produksi (postgres.js lewat protokol jaringan) dan driver lokal diuji dengan skenario yang sama.
describe.each(['pglite', 'postgres'])('driver %s', (driver) => {
  let pg: PGlite, server: PGLiteSocketServer | undefined, on: Db
  const users: string[] = []
  const as = <T,>(i: number, fn: (c: { q: Query; userId: string; today: Day }) => Promise<T>) =>
    asUser(users[i], (q) => fn({ q, userId: users[i], today: today() }), on)
  const state = async (i = 0) => (await as(i, (c) => loadState(c.q, c.today)))!
  const expense = (amount: number, category: 'makan' | 'jajan' = 'makan', day = '2026-10-28', note = '') =>
    as(0, (c) => m.createTransaction(c, { type: 'expense', amount, category, day, note }, 5))

  beforeAll(async () => {
    vi.stubEnv('FAKE_TODAY', '2026-10-28')
    pg = await PGlite.create()
    await migrateLocal(pg)
    for (const e of ['a@x.id', 'b@x.id'])
      users.push((await pg.query<{ id: string }>("insert into auth.users (email, encrypted_password) values ($1, '-') returning id::text", [e])).rows[0].id)
    if (driver === 'postgres') {
      const port = 55_432
      server = new PGLiteSocketServer({ db: pg, port, host: '127.0.0.1', maxConnections: 5 })
      await server.start()
      on = postgresDb(`postgres://postgres:postgres@127.0.0.1:${port}/postgres`)
    } else on = pgliteDb(pg)
    for (const i of [0, 1]) {
      await as(i, (c) => m.saveSetup(c, `User ${i}`, { ...setup, sources: [{ ...setup.sources[0], kind: 'other' }] })) // butuh migrasi 20261225000001
      await as(i, (c) => m.saveSetup(c, `User ${i}`, setup)) // "Ubah data" lalu simpan lagi
      await as(i, (c) => m.finishSetup(c))
    }
  })
  afterAll(async () => { await server?.stop(); vi.unstubAllEnvs() }, 5000)

  it('onboarding: 12 hari, Rp180.000 wajib, Rp35.000 per hari', async () => {
    const s = await state()
    expect(s.runway).toMatchObject({ daysToIncome: 12, reserved: 180_000, freeMoney: 420_000, safeDailyLimit: 35_000, status: 'aman' })
    expect(s.upcoming.map((u) => u.due)).toEqual(['2026-10-31', '2026-11-01', '2026-11-03', '2026-11-06', '2026-11-07'])
    expect(s.period).toMatchObject({ startDate: '2026-10-28', endDate: '2026-11-08', budgetTotal: 600_000 })
  })
  it('onboarding tidak bisa diulang setelah selesai', async () => {
    await expect(as(0, (c) => m.saveSetup(c, 'X', setup))).rejects.toThrow('sudah selesai')
  })

  it('RLS: user B tidak melihat dan tidak bisa mengubah data user A', async () => {
    const t = await expense(10_000)
    await as(0, (c) => m.saveGoal(c, { name: 'Milik A', target: 100_000, targetDate: null, already: 50_000 }, null))
    await as(0, (c) => m.addWish(c, { name: 'Milik A', amount: 1000, category: 'jajan', remindOn: null }))
    await as(0, (c) => m.sendFeedback(c, 'saran', 'Halo'))
    for (const table of ['savings_goals', 'savings_moves', 'wishes', 'feedback', 'profiles', 'accounts', 'income_sources', 'academic_events', 'obligations', 'periods', 'category_budgets', 'transactions', 'app_events']) {
      const col = table === 'profiles' ? 'id' : 'user_id'
      const seen = await as(1, (c) => c.q<{ n: number }>(`select count(*)::int n from ${table} where ${col} <> $1::text::uuid`, [users[1]]))
      expect([table, seen[0].n]).toEqual([table, 0])
      const all = (await pg.query<{ n: number }>(`select count(*)::int n from ${table} where ${col} = $1`, [users[0]])).rows[0].n
      expect(all, `${table} user A berisi`).toBeGreaterThan(0)
    }
    await expect(as(1, (c) => m.setTransactionDeleted(c, t.id, true))).rejects.toThrow('tidak ditemukan')
    await expect(as(1, (c) => c.q("insert into accounts (user_id, kind, opening_balance) values ($1::text::uuid, 'total', 1)", [users[0]]))).rejects.toThrow(/row-level security/)
    const periodA = (await state(0)).period.id
    expect(await as(1, (c) => c.q('select * from report_by_category($1::text::uuid)', [periodA]))).toEqual([])
    await expect(as(1, (c) => c.q("insert into category_budgets (user_id, period_id, category, limit_amount) values ($1::text::uuid, $2::text::uuid, 'makan', 1)", [users[1], periodA]))).rejects.toThrow()
    const goalA = (await as(0, (c) => loadGoals(c.q)))[0].id
    await expect(as(1, (c) => m.moveSavings(c, goalA, 1000))).rejects.toThrow('tidak ditemukan')
    await expect(as(1, (c) => c.q('insert into savings_moves (user_id, goal_id, amount) values ($1::text::uuid, $2::text::uuid, 1)', [users[1], goalA]))).rejects.toThrow()
    await as(0, (c) => m.deleteGoal(c, goalA))
    await as(0, (c) => c.q('update savings_moves set from_balance = false')) // saldo skenario berikutnya kembali seperti semula
    await as(0, (c) => m.setTransactionDeleted(c, t.id, true))
  })

  it('tabungan: pindah dari saldo, ambil lagi, hapus mengembalikan isinya', async () => {
    const before = await state()
    const goals = () => as(0, (c) => loadGoals(c.q))
    await as(0, (c) => m.lockBuffer(c, 100_000))
    const [e] = await goals()
    expect(e).toMatchObject({ kind: 'emergency', saved: 100_000, target: 300_000 })
    expect((await state()).balance).toBe(before.balance - 100_000)
    await as(0, (c) => m.lockBuffer(c, 10_000)) // yang kedua menambah, bukan membuat baru
    expect((await goals()).map((g) => g.saved)).toEqual([110_000])
    await as(0, (c) => m.moveSavings(c, e.id, -110_000))
    expect((await state()).runway).toEqual(before.runway)
    await expect(as(0, (c) => m.moveSavings(c, e.id, -1))).rejects.toThrow('tinggal Rp0')
    await expect(as(0, (c) => m.moveSavings(c, e.id, before.runway.freeMoney + 1))).rejects.toThrow('Uang bebasmu tinggal')

    // Uang yang sudah terkumpul di luar app tidak mengurangi saldo, tapi masuk ke saldo saat targetnya dihapus.
    await as(0, (c) => m.saveGoal(c, { name: 'Tiket', target: 350_000, targetDate: '2026-12-20', already: 200_000 }, null))
    expect((await state()).balance).toBe(before.balance)
    const g = (await goals()).find((x) => x.name === 'Tiket')!
    await as(0, (c) => m.moveSavings(c, g.id, 5_000))
    await as(0, (c) => m.deleteGoal(c, g.id))
    expect((await state()).balance).toBe(before.balance + 200_000)
    expect((await goals()).map((x) => x.name)).toEqual(['Dana darurat'])
    await as(0, (c) => m.adjustBalance(c, before.balance))
  })

  it('nanti dulu, profil, pengingat, dan ekspor', async () => {
    await as(0, (c) => m.addWish(c, { name: 'Sepatu', amount: 250_000, category: 'pribadi', remindOn: '2026-11-16' }))
    const [w] = await as(0, (c) => loadWishes(c.q))
    expect(w).toMatchObject({ name: 'Sepatu', remindOn: '2026-11-16' })
    await as(1, (c) => m.deleteWish(c, w.id))
    expect(await as(0, (c) => loadWishes(c.q))).toHaveLength(2)
    await as(0, (c) => m.updateProfile(c, { name: 'Raka', busyDays: [1, 2], campus: 'UNJ', study: 'PTIK', residence: 'kos' }))
    await as(0, (c) => m.setAlerts(c, { warn80: true, warn100: true, daily: false, agenda: true, weekly: true }))
    expect(await state()).toMatchObject({ busyDays: [1, 2], profile: { campus: 'UNJ', residence: 'kos' }, alerts: { daily: false, weekly: true } })
    expect((await state(1)).profile.campus).toBe('')
    await expect(as(0, (c) => m.setAvatar(c, 'data:text/html;base64,AAAA'))).rejects.toThrow()
    const a = await expense(7_000, 'jajan', '2026-10-28', 'ekspor')
    expect((await as(0, (c) => loadExport(c.q, '2026-10-28', '2026-10-28'))).map((t) => t.note)).toContain('ekspor')
    expect(await as(0, (c) => loadExport(c.q, null, '2026-10-27'))).toEqual([])
    await as(0, (c) => m.setTransactionDeleted(c, a.id, true))
  })

  it('catat → angka berubah → batalkan → angka kembali', async () => {
    const before = await state()
    const r = await expense(13_000, 'jajan', '2026-10-28', 'Kopi susu')
    expect(r).toMatchObject({ title: 'Kopi susu', remainingBefore: 35_000, remainingAfter: 22_000, limitToday: 35_000 })
    const mid = await state()
    expect(mid.balance).toBe(before.balance - 13_000)
    expect(mid.runway.safeDailyLimit).toBe(35_000)
    await as(0, (c) => m.setTransactionDeleted(c, r.id, true))
    expect((await state()).runway).toEqual(before.runway)
  })
  it('menolak tanggal di masa depan', async () => {
    await expect(expense(1000, 'makan', '2026-10-29')).rejects.toThrow('Agenda Biaya')
  })

  it('peringatan muncul sekali per ambang, dan boleh muncul lagi setelah dibatalkan', async () => {
    const limit = (await state()).usage.find((u) => u.slug === 'makan')!.limit
    const a = await expense(Math.ceil(limit * 0.81))
    expect(a.alert).toMatchObject({ category: 'makan', threshold: 80, pct: 81 })
    expect((await expense(100)).alert).toBeNull()
    const { move } = a.alert!
    await as(0, (c) => m.moveBudget(c, move!.from, 'makan', move!.amount))
    const after = (await state()).usage
    expect(after.find((u) => u.slug === 'makan')!.limit).toBe(limit + move!.amount)
    expect(after.find((u) => u.slug === 'makan')!.level).toBe('ok')
    await as(0, (c) => m.setTransactionDeleted(c, a.id, true))
    expect((await expense(Math.ceil((limit + move!.amount) * 0.85))).alert?.threshold).toBe(80)
    await expect(as(0, (c) => m.moveBudget(c, 'iuran', 'makan', 9_000_000))).rejects.toThrow('tidak cukup')
  })

  it('bayar kebutuhan wajib: uang bebas dan belanja harian tidak berubah, batalkan mengembalikan jadwal', async () => {
    const before = await state()
    const o = before.upcoming[0]
    const paid = await as(0, (c) => m.payObligation(c, o.id, o.due))
    const mid = await state()
    expect(mid.upcoming[0].due).not.toBe('2026-10-31')
    expect(mid.runway).toMatchObject({ freeMoney: before.runway.freeMoney, spentToday: before.runway.spentToday, reserved: before.runway.reserved - 25_000 })
    await expect(as(0, (c) => m.payObligation(c, o.id, o.due))).rejects.toThrow('sudah diperbarui')
    await as(0, (c) => m.setTransactionDeleted(c, paid.id, true))
    expect((await state()).runway).toEqual(before.runway)
  })

  it('riwayat: cari, filter, dan karakter khusus', async () => {
    await expense(5_000, 'jajan', '2026-10-28', '100% kopi')
    const find = (f: object) => as(0, async (c) => (await loadHistory(c.q, (await loadState(c.q, c.today))!.period, { limit: 50, ...f })).items)
    expect((await find({ q: '100%' })).map((t) => t.note)).toEqual(['100% kopi'])
    expect(await find({ q: '%' })).toHaveLength(1)
    expect((await find({ category: 'jajan' })).every((t) => t.category === 'jajan')).toBe(true)
    expect(await find({ type: 'income' })).toEqual([])
    const page = await as(0, async (c) => loadHistory(c.q, (await loadState(c.q, c.today))!.period, { limit: 1 }))
    expect(page).toMatchObject({ more: true })
  })

  it('batas harian, adaptive, saldo, dan preset', async () => {
    await as(0, (c) => m.setDailyLimit(c, true))
    expect((await state()).period.override).toBeGreaterThan(0)
    await as(0, (c) => m.setDailyLimit(c, false))
    await expect(as(0, (c) => m.setAdaptive(c, true))).rejects.toThrow('belum cukup')
    await as(0, (c) => m.adjustBalance(c, 777_000))
    expect((await state()).balance).toBe(777_000)
    await as(0, (c) => m.applyPreset(c, 'hemat', 1_500_000))
    expect((await state()).usage.find((u) => u.slug === 'jajan')!.limit).toBe(150_000)
  })

  it('uang masuk: periode baru, saldo naik, laporan membandingkan', async () => {
    vi.stubEnv('FAKE_TODAY', '2026-11-10')
    const s = await state()
    await as(0, (c) => m.receiveIncome(c, s.primary.id, 1_500_000, addMonths(s.primary.nextDate, 1)))
    const n = await state()
    expect(n.balance).toBe(777_000 + 1_500_000)
    expect(n.period).toMatchObject({ startDate: '2026-11-09', endDate: '2026-12-08', budgetTotal: 1_500_000, preset: 'hemat' })
    expect(n.runway.daysToIncome).toBe(29)
    const r = await as(0, (c) => loadReport(c.q, c.today))
    expect(r.periods).toHaveLength(2)
    expect(r.current).toMatchObject({ totalIn: 1_500_000, totalOut: 0 })
    expect(r.previous!.totalOut).toBeGreaterThan(0)
    expect(r.previous!.end).toBe(addDays('2026-11-09', -1))
    const week = await as(0, (c) => loadReport(c.q, c.today, undefined, 'minggu'))
    expect(week.current).toMatchObject({ start: '2026-11-09', end: '2026-11-10', days: 2 })
    const three = await as(0, (c) => loadReport(c.q, c.today, undefined, '3bulan'))
    expect(three.current).toMatchObject({ start: '2026-10-28', end: '2026-11-10', totalOut: r.previous!.totalOut, budget: 3_000_000 })
    vi.stubEnv('FAKE_TODAY', '2026-10-28')
  })
  it('hapus akun menghapus semua data sendiri saja', async () => {
    await as(1, (c) => m.deleteAccount(c))
    const count = async (t: string, col: string, i: number) => (await pg.query<{ n: number }>(`select count(*)::int n from ${t} where ${col} = $1`, [users[i]])).rows[0].n
    for (const [t, col] of [['auth.users', 'id'], ['profiles', 'id'], ['obligations', 'user_id'], ['app_events', 'user_id']]) {
      expect([t, await count(t, col, 1)]).toEqual([t, 0])
      expect(await count(t, col, 0), t).toBeGreaterThan(0)
    }
  })
})
