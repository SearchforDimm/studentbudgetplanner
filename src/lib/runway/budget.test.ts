import { describe, expect, it } from 'vitest'
import { adaptiveSuggestion } from './adaptive'
import { allocateBudget, categoryUsage, crossedThreshold, suggestMove, type Usage } from './budget'
import { buildInsights } from './insights'
import { simulatePurchase, type SimulationInput } from './simulate'

const u = (slug: Usage['slug'], spent: number, limit: number, nextDue: string | null = null, reserved = 0): Usage =>
  ({ ...categoryUsage({ slug, spent, limit, reserved, nextDue }) })

describe('anggaran kategori', () => {
  it('Seimbang dari Rp1.500.000 sama dengan frame 13', () => {
    expect(allocateBudget(1_500_000, 'seimbang')).toEqual({
      makan: 500_000, jajan: 200_000, pribadi: 180_000, transport: 150_000, fotokopi: 45_000, laundry: 60_000, iuran: 30_000, lainnya: 85_000,
    })
  })
  it('tagihan wajib selalu muat, selisihnya diambil dari kategori lain', () => {
    const b = allocateBudget(1_500_000, 'seimbang', { lainnya: 600_000 })
    expect(b.lainnya).toBe(600_000)
    expect(Object.values(b).reduce((x, y) => x + y)).toBe(1_250_000)
    expect(Math.min(...Object.values(b))).toBeGreaterThanOrEqual(0)
  })
  it('batas tetap kelipatan ribuan walau dipotong untuk tagihan', () => {
    const b = allocateBudget(600_000, 'seimbang', { laundry: 60_000, transport: 50_000, iuran: 30_000, fotokopi: 40_000 })
    expect(Object.values(b).filter((v) => v % 1000)).toEqual([])
    expect(Object.values(b).reduce((x, y) => x + y)).toBe(500_000)
  })
  it('badge: 81% oker, habis, jatuh tempo, netral', () => {
    expect(u('makan', 405_000, 500_000)).toMatchObject({ pct: 81, level: 'warn', badge: '81%' })
    expect(u('fotokopi', 45_000, 45_000)).toMatchObject({ level: 'over', badge: 'Habis' })
    expect(u('laundry', 0, 60_000, '2026-11-01')).toMatchObject({ level: 'ok', badge: '1 Nov' })
    expect(u('transport', 90_000, 150_000)).toMatchObject({ level: 'ok', badge: '60%' })
    expect(u('jajan', 5_000, 0)).toMatchObject({ level: 'over', badge: 'Habis' })
    // 79,9% belum 80%
    expect(u('makan', 399_500, 500_000)).toMatchObject({ level: 'ok', pct: 79 })
  })
  it('peringatan hanya saat menembus ambang yang aktif', () => {
    const both = { warn80: true, warn100: true }
    expect(crossedThreshold(390_000, 405_000, 500_000, both)).toBe(80)
    expect(crossedThreshold(405_000, 410_000, 500_000, both)).toBeNull()
    expect(crossedThreshold(390_000, 510_000, 500_000, both)).toBe(100)
    expect(crossedThreshold(390_000, 510_000, 500_000, { warn80: true, warn100: false })).toBe(80)
    expect(crossedThreshold(390_000, 405_000, 500_000, { warn80: false, warn100: true })).toBeNull()
  })
  it('saran geser: donor paling longgar, bukan yang punya tagihan', () => {
    const all = [u('makan', 405_000, 500_000), u('pribadi', 135_000, 180_000), u('transport', 60_000, 150_000), u('laundry', 0, 60_000, '2026-11-01', 60_000)]
    expect(suggestMove(all, 'makan')).toMatchObject({ from: 'transport', amount: 10_000 })
    expect(suggestMove([all[0], all[3]], 'makan')).toBeNull()
  })
  it('donor tidak ikut menembus 80%', () => {
    const s = suggestMove([u('makan', 900_000, 500_000), u('pribadi', 135_000, 180_000)], 'makan')
    expect(s === null || 135_000 / (180_000 - s.amount) < 0.8).toBe(true)
  })
})

describe('simulasi', () => {
  const base: SimulationInput = {
    today: '2026-10-28', balance: 600_000, nextIncomeDate: '2026-11-09', reserved: 180_000, spentToday: 0,
    recentDailySpend: [50_000], price: 250_000, date: '2026-10-28', nextIncomeAmount: 1_500_000,
    category: { spent: 135_000, limit: 1_000_000 },
  }
  it('Rp250rb: batas 35rb → 14rb, hati-hati', () => {
    const r = simulatePurchase(base)
    expect(r.before.safeDailyLimit).toBe(35_000)
    expect(r.after.safeDailyLimit).toBe(14_100)
    expect(r).toMatchObject({ verdict: 'hati-hati', saferDate: '2026-11-09' })
  })
  it('Rp500rb: belum sekarang, lebih aman 9 Nov', () => {
    expect(simulatePurchase({ ...base, price: 500_000 })).toMatchObject({ verdict: 'belum-sekarang', saferDate: '2026-11-09' })
  })
  it('kecil dan kategori longgar: aman', () => {
    expect(simulatePurchase({ ...base, price: 20_000 })).toMatchObject({ verdict: 'aman', saferDate: null })
  })
  it('pengguna baru tanpa riwayat tidak otomatis ditolak', () => {
    expect(simulatePurchase({ ...base, recentDailySpend: [], price: 20_000 }).verdict).toBe('aman')
  })
  it('dari aman jadi kurang: belum sekarang', () => {
    expect(simulatePurchase({ ...base, recentDailySpend: [30_000], price: 100_000 }).verdict).toBe('belum-sekarang')
  })
  it('beli setelah uang masuk tidak mengubah batas sekarang', () => {
    const r = simulatePurchase({ ...base, date: '2026-11-10' })
    expect(r.after).toEqual(r.before)
    expect(r.verdict).toBe('aman')
  })
  it('lebih mahal dari kiriman berikutnya: tidak ada tanggal aman', () => {
    expect(simulatePurchase({ ...base, price: 2_000_000 })).toMatchObject({ verdict: 'belum-sekarang', saferDate: null })
  })
})

describe('adaptive', () => {
  const spend = (busy: number, light: number, days = 28) => new Map(Array.from({ length: days }, (_, i) => {
    const d = new Date(Date.UTC(2026, 9, 27 - i)); const k = d.toISOString().slice(0, 10)
    return [k, [1, 2, 3, 4].includes(d.getUTCDay()) ? busy : light] as const
  }))
  const args = { today: '2026-10-28', nextIncomeDate: '2026-11-09', freeMoney: 420_000, busyDays: [1, 2, 3, 4], since: '2026-09-01' }
  it('41rb vs 27rb → 6×42rb + 6×28rb = 420rb', () => {
    const s = adaptiveSuggestion({ ...args, foodByDay: spend(41_000, 27_000) })!
    expect(s).toMatchObject({ busyAvg: 41_000, lightAvg: 27_000, busyLimit: 42_000, lightLimit: 28_000, busyCount: 6, lightCount: 6 })
  })
  it('diam kalau data kurang dari 14 hari atau selisih di bawah 20%', () => {
    expect(adaptiveSuggestion({ ...args, since: '2026-10-20', foodByDay: spend(41_000, 27_000) })).toBeNull()
    expect(adaptiveSuggestion({ ...args, foodByDay: spend(30_000, 27_000) })).toBeNull()
  })
})

describe('insight', () => {
  const cur = { totalOut: 900_000, categories: [{ slug: 'makan' as const, spent: 405_000 }, { slug: 'jajan' as const, spent: 180_000 }], daily: [{ day: '2026-10-10', spent: 90_000 }, { day: '2026-10-11', spent: 20_000 }], days: 20 }
  it('tiga kalimat dengan pembanding', () => {
    const r = buildInsights(cur, { ...cur, totalOut: 1_500_000, days: 30 })
    expect(r).toHaveLength(3)
    expect(r[0]).toContain('Makan & minum')
    expect(r[1]).toContain('10 Okt')
    expect(r[2]).toContain('10% lebih hemat')
  })
  it('tanpa periode lalu tidak ada perbandingan; tanpa data kosong', () => {
    expect(buildInsights(cur, null)).toHaveLength(2)
    expect(buildInsights({ totalOut: 0, categories: [], daily: [], days: 1 }, null)).toEqual([])
  })
})
