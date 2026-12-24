import { categoryName, type Slug } from '@/lib/categories'
import { rupiah, rupiahShort } from '@/lib/format'
import { categoryUsage } from '@/lib/runway/budget'
import { Badge } from './bits'

/** Warna mengikuti kategorinya, bukan urutannya. Enam pertama dari frame Desktop 06. */
const COLOR: Record<Slug, string> = { makan: '#2f5241', jajan: '#c9953b', pribadi: '#7fa694', transport: '#b5553b', fotokopi: '#d8c79b', lainnya: '#a3a08a', laundry: '#3b6fb0', iuran: '#a04f8f' }

export function CategoryDonut({ items, total }: { items: { slug: Slug; spent: number; limit: number }[]; total: number }) {
  const at = (i: number) => (items.slice(0, i).reduce((a, x) => a + x.spent, 0) / total) * 100
  return (
    <div className="flex flex-wrap items-center gap-4 lg:gap-7">
      <div className="relative mx-auto size-44 shrink-0" role="img" aria-label={`Total ${rupiah(total)}. Rinciannya ada di daftar di samping.`}>
        <svg viewBox="0 0 42 42" className="-rotate-90">
          {items.map((x, i) => {
            const v = (x.spent / total) * 100
            return <circle key={x.slug} cx="21" cy="21" r="15.915" fill="none" stroke={COLOR[x.slug]} strokeWidth="6.5" strokeDasharray={`${items.length > 1 ? Math.max(0.3, v - 0.7) : v} 100`} strokeDashoffset={-at(i)}><title>{`${categoryName(x.slug)} ${rupiah(x.spent)}`}</title></circle>
          })}
        </svg>
        <p className="absolute inset-0 grid place-content-center text-center"><b className="text-[19px] leading-tight font-extrabold tracking-tight">{rupiahShort(total)}</b><span className="text-[12px] text-muted">terpakai</span></p>
      </div>
      <ul className="w-full divide-y divide-line lg:hidden print:hidden">
        {items.map((x) => {
          const u = categoryUsage({ ...x, reserved: 0, nextDue: null })
          return <li key={x.slug} className="flex items-center gap-3 py-2.5"><span className="size-3 shrink-0 rounded-[4px]" style={{ background: COLOR[x.slug] }} aria-hidden /><span className="min-w-0 flex-1"><b className="block font-semibold">{categoryName(x.slug)}</b><span className="text-[12px] text-muted">{rupiah(x.spent)} dari {rupiah(x.limit)} · {Math.round((x.spent / total) * 100)}%</span></span>{u.level === 'ok' ? <span className="text-[13px]">{u.badge}</span> : <Badge tone={u.level}>{u.badge}</Badge>}</li>
        })}
      </ul>
      <ul className="hidden min-w-60 flex-1 space-y-2 lg:block print:block">
        {items.map((x) => (
          <li key={x.slug} className="flex items-center gap-2.5"><span className="size-3 shrink-0 rounded-[4px]" style={{ background: COLOR[x.slug] }} aria-hidden /><span className="flex-1 font-medium">{categoryName(x.slug)}</span><span className="text-muted tabular-nums">{rupiah(x.spent)}</span><b className="w-10 text-right tabular-nums">{Math.round((x.spent / total) * 100)}%</b></li>
        ))}
      </ul>
    </div>
  )
}

/** Rata-rata harian per minggu atau per periode. Hanya batang terakhir yang dibandingkan dengan batas, karena batas lama tidak disimpan. */
export function TrendBars({ bars, limit }: { bars: { label: string; avg: number }[]; limit: number | null }) {
  const top = Math.max(1, limit ?? 0, ...bars.map((b) => b.avg)), pct = (v: number) => (v / top) * 100
  const overLast = limit !== null && bars.length > 0 && bars[bars.length - 1].avg > limit
  return (
    <div role="img" aria-label={`${bars.map((b) => `${b.label}: ${rupiah(b.avg)} per hari`).join('; ')}${limit ? `. Batas aman sekarang ${rupiah(limit)} per hari` : ''}.`}>
      <div className="relative mt-8 flex h-44 items-end justify-around gap-4 border-b border-line">
        {bars.map((b, i) => {
          const over = overLast && i === bars.length - 1
          return <div key={b.label} className="relative w-full max-w-24" style={{ height: `${pct(b.avg)}%` }}><b className={`absolute -top-7 left-1/2 z-10 -translate-x-1/2 bg-surface px-1 whitespace-nowrap ${over ? 'text-danger-ink' : ''}`}>{rupiahShort(Math.round(b.avg / 100) * 100)}</b><div className={`h-full rounded-t-lg ${over ? 'bg-danger' : 'bg-primary'}`} /></div>
        })}
        {limit !== null && <div className="absolute inset-x-0 border-t-2 border-dashed border-ink" style={{ bottom: `${pct(limit)}%` }} />}
      </div>
      <div className="mt-2 flex justify-around gap-4 text-center text-[13px] text-muted">{bars.map((b) => <span key={b.label} className="w-full max-w-28">{b.label}</span>)}</div>
      {limit !== null && <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] font-medium"><span className="flex items-center gap-2"><span className="w-5 border-t-2 border-dashed border-ink" />Batas aman {rupiah(limit)}/hari</span>{overLast && <span className="flex items-center gap-2"><span className="size-3 rounded-[4px] bg-danger" />Di atas batas</span>}</p>}
    </div>
  )
}
