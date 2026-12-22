import { describe, expect, it } from 'vitest'
import { addMonths, jakartaDay } from '../date'
import { computeProjection, computeRunway, expandObligations, recentDailySpend, type RunwayInput } from './runway'

// Angka dari frame 06, 07, dan 08.
const design: RunwayInput = {
  today: '2026-10-28', balance: 600_000, nextIncomeDate: '2026-11-09', reserved: 180_000,
  recentDailySpend: [], spentToday: 0,
}
const pattern50 = [50_000, 40_000, 60_000, 50_000, 30_000, 70_000, 50_000]

describe('computeRunway', () => {
  it('pengguna baru: 12 dari 12 hari, Rp35.000/hari, aman', () => {
    expect(computeRunway(design)).toMatchObject({
      daysToIncome: 12, freeMoney: 420_000, safeDailyLimit: 35_000, remainingToday: 35_000,
      avgDailySpend: 35_000, runwayDays: 12, runOutDate: null, shortfall: 0, status: 'aman',
    })
  })
  it('pola Rp50.000/hari: habis 5 Nov, kurang Rp180.000', () => {
    expect(computeRunway({ ...design, recentDailySpend: pattern50 })).toMatchObject({
      avgDailySpend: 50_000, runwayDays: 8, runOutDate: '2026-11-05', shortfall: 180_000, status: 'kurang',
    })
  })
  it('belanja hari ini tidak menggerus batas hari ini dua kali', () => {
    const r = computeRunway({ ...design, balance: 578_000, spentToday: 22_000, recentDailySpend: pattern50 })
    expect(r).toMatchObject({ safeDailyLimit: 35_000, remainingToday: 13_000, freeMoney: 398_000, tomorrowLimit: 36_100, shortfall: 180_000 })
  })
  it('habis tepat di batas: batas besok tetap', () => {
    expect(computeRunway({ ...design, balance: 565_000, spentToday: 35_000 })).toMatchObject({ remainingToday: 0, tomorrowLimit: 35_000 })
  })
  it('saldo di bawah kebutuhan wajib', () => {
    expect(computeRunway({ ...design, balance: 100_000 })).toMatchObject({
      freeMoney: -80_000, safeDailyLimit: 0, runwayDays: 0, runOutDate: '2026-10-28', shortfall: 80_000, status: 'kurang',
    })
  })
  it('hari uang masuk = hari ini atau sudah lewat tetap dihitung satu hari', () => {
    expect(computeRunway({ ...design, nextIncomeDate: '2026-10-28' })).toMatchObject({ daysToIncome: 1, safeDailyLimit: 420_000 })
    expect(computeRunway({ ...design, nextIncomeDate: '2026-10-20' }).daysToIncome).toBe(1)
  })
  it('batas yang dipasang pengguna hanya bisa menurunkan batas', () => {
    expect(computeRunway({ ...design, override: 30_000 }).safeDailyLimit).toBe(30_000)
    expect(computeRunway({ ...design, override: 90_000 }).safeDailyLimit).toBe(35_000)
  })
  it('adaptive: hari penuh Rp42.000, hari ringan Rp28.000, total tetap', () => {
    const adaptive = { ratio: 41 / 27, busyDays: [1, 2, 3, 4] }
    expect(computeRunway({ ...design, adaptive }).safeDailyLimit).toBe(42_000)
    // 30 Okt = Jumat
    expect(computeRunway({ ...design, today: '2026-10-30', balance: 516_000, adaptive }).safeDailyLimit).toBe(28_000)
  })
})

describe('expandObligations', () => {
  const o = { id: 'x', name: 'Transport', category: 'transport' as const, amount: 25_000, source: 'routine' as const }
  it('mingguan: 31 Okt dan 7 Nov', () => {
    expect(expandObligations([{ ...o, dueDate: '2026-10-31', recurrence: 'weekly', recurrenceDay: 31, done: false }], '2026-11-09').map((x) => x.due))
      .toEqual(['2026-10-31', '2026-11-07'])
  })
  it('jatuh tempo di hari uang masuk ditanggung periode berikutnya', () => {
    expect(expandObligations([{ ...o, dueDate: '2026-11-09', recurrence: 'monthly', recurrenceDay: 9, done: false }], '2026-11-09')).toEqual([])
  })
  it('yang sudah selesai dilewati, yang telat tetap dihitung', () => {
    expect(expandObligations([
      { ...o, dueDate: '2026-10-20', recurrence: 'once', recurrenceDay: 20, done: false },
      { ...o, dueDate: '2026-10-30', recurrence: 'once', recurrenceDay: 30, done: true },
    ], '2026-11-09').map((x) => x.due)).toEqual(['2026-10-20'])
  })
})

it('seminggu tanpa catatan bukan pola Rp0/hari', () => {
  const r = computeRunway({ ...design, recentDailySpend: [0, 0, 0, 0, 0, 0, 0] })
  expect(r).toMatchObject({ hasHistory: false, avgDailySpend: 35_000, runwayDays: 12 })
})

describe('recentDailySpend', () => {
  it('tujuh hari penuh sebelum hari ini, hari kosong dihitung nol', () => {
    const r = recentDailySpend(new Map([['2026-10-27', 56_000], ['2026-10-28', 999]]), '2026-10-28', '2026-10-01')
    expect(r).toHaveLength(7)
    expect(r.reduce((a, b) => a + b)).toBe(56_000)
  })
  it('pengguna yang baru mulai kemarin hanya punya satu hari', () => {
    expect(recentDailySpend(new Map([['2026-10-27', 56_000]]), '2026-10-28', '2026-10-27')).toEqual([56_000])
    expect(recentDailySpend(new Map(), '2026-10-28', '2026-10-28')).toEqual([])
  })
})

it('proyeksi: turun ke −Rp180rb, garis batas ke Rp0', () => {
  const p = computeProjection(computeRunway({ ...design, recentDailySpend: pattern50 }), design.today)
  expect(p[0]).toEqual({ day: '2026-10-28', pattern: 420_000, limit: 420_000 })
  expect(p.at(-1)).toEqual({ day: '2026-11-09', pattern: -180_000, limit: 0 })
  expect(p).toHaveLength(13)
})

describe('tanggal', () => {
  it('23.59 WIB masih hari yang sama, 00.01 WIB sudah besok', () => {
    expect(jakartaDay(new Date('2026-10-28T16:59:00Z'))).toBe('2026-10-28')
    expect(jakartaDay(new Date('2026-10-28T17:01:00Z'))).toBe('2026-10-29')
  })
  it('tanggal 31 tidak bergeser permanen', () => {
    expect(addMonths('2027-01-31', 1, 31)).toBe('2027-02-28')
    expect(addMonths('2027-02-28', 1, 31)).toBe('2027-03-31')
  })
})
