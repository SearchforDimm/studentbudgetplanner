/** Tanggal kalender 'YYYY-MM-DD' di zona Asia/Jakarta. Aritmetika lewat UTC supaya tidak pernah bergeser. */
export type Day = string
export type Recurrence = 'once' | 'weekly' | 'monthly'

const DAY_MS = 86_400_000
const utc = (d: Day) => new Date(`${d}T00:00:00Z`)
const iso = (d: Date): Day => d.toISOString().slice(0, 10)

export const jakartaDay = (at: Date): Day => at.toLocaleDateString('en-CA', { timeZone: 'Asia/Jakarta' })
export const jakartaTime = (at: Date) => at.toLocaleTimeString('en-GB', { timeZone: 'Asia/Jakarta', hour12: false })
export const addDays = (d: Day, n: number): Day => iso(new Date(utc(d).getTime() + n * DAY_MS))
export const diffDays = (from: Day, to: Day) => Math.round((utc(to).getTime() - utc(from).getTime()) / DAY_MS)
/** 0 = Minggu */
export const weekday = (d: Day) => utc(d).getUTCDay()
export const dayOfMonth = (d: Day) => Number(d.slice(8))

/** Geser n bulan ke tanggal `day`, dipotong ke hari terakhir bulan itu (31 Jan → 28 Feb → 31 Mar). */
export function addMonths(d: Day, n: number, day = dayOfMonth(d)): Day {
  const first = new Date(Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1 + n, 1))
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate()
  first.setUTCDate(Math.min(day, last))
  return iso(first)
}

export const nextOccurrence = (d: Day, r: Recurrence, day: number): Day =>
  r === 'weekly' ? addDays(d, 7) : r === 'monthly' ? addMonths(d, 1, day) : d

const fmt = (o: Intl.DateTimeFormatOptions) => {
  const f = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', ...o })
  return (d: Day) => f.format(utc(d))
}
/** Senin, 9 November 2026 */
export const fmtFull = fmt({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
/** Rabu, 28 Oktober */
export const fmtLong = fmt({ weekday: 'long', day: 'numeric', month: 'long' })
/** Senin, 9 Nov */
export const fmtMid = fmt({ weekday: 'long', day: 'numeric', month: 'short' })
/** Sab, 31 Okt */
export const fmtShort = fmt({ weekday: 'short', day: 'numeric', month: 'short' })
/** 9 Nov */
export const fmtDay = fmt({ day: 'numeric', month: 'short' })
/** Des 2026 */
export const fmtMonth = fmt({ month: 'short', year: 'numeric' })
/** 2–6 Nov, atau 28 Okt – 8 Nov kalau bulannya beda. */
export const fmtRange = (a: Day, b: Day) => (a === b ? fmtDay(a) : a.slice(0, 7) === b.slice(0, 7) ? `${dayOfMonth(a)}–${fmtDay(b)}` : `${fmtDay(a)} – ${fmtDay(b)}`)
