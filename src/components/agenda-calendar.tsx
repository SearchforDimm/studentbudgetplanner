import type { AcademicEvent } from '@/lib/data'
import { addDays, dayOfMonth, diffDays, fmtDay, fmtRange, weekday, type Day } from '@/lib/date'
import { rupiahShort } from '@/lib/format'
import { expandObligations, type Obligation, type ObligationSource } from '@/lib/runway/runway'
import { Badge, cx } from './bits'

const DOT: Record<ObligationSource, string> = { routine: 'bg-primary', academic: 'bg-amber-ink', organization: 'bg-muted', planned: 'bg-danger' }
const INK: Record<ObligationSource, string> = { routine: 'max-lg:text-primary', academic: 'max-lg:text-amber-ink', organization: 'max-lg:text-muted', planned: 'max-lg:text-danger-ink' }

/** Kalender dari Senin minggu ini sampai minggu setelah uang masuk (3–6 minggu). */
export function AgendaCalendar({ today, income, obligations, events }: { today: Day; income: Day; obligations: Obligation[]; events: AcademicEvent[] }) {
  const start = addDays(today, -((weekday(today) + 6) % 7))
  const weeks = Math.min(6, Math.max(3, Math.floor(diffDays(start, income) / 7) + 1)), end = addDays(start, weeks * 7 - 1)
  const costs = expandObligations(obligations, addDays(end, 1))
  return (
    <div role="img" aria-label={`Kalender agenda biaya ${fmtDay(start)} sampai ${fmtDay(end)}. Rinciannya ada di daftar.`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><p className="text-[16px] font-bold lg:text-[14px]">{fmtDay(start)} – {fmtDay(end)}</p>
        <span className="flex flex-wrap gap-1.5 lg:hidden">{events.filter((e) => e.startDate <= end && e.endDate >= start).slice(0, 2).map((e) => <Badge key={e.id} tone="warn">{e.name.split(' ')[0]} {fmtRange(e.startDate, e.endDate)}</Badge>)}</span></div>
      <div className="grid grid-cols-7 gap-1 text-[11px] max-lg:text-center lg:gap-1.5 lg:text-[12px]">
        {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => <span key={d} className="pb-1 text-center font-medium text-muted">{d}</span>)}
        {Array.from({ length: weeks * 7 }, (_, i) => {
          const d = addDays(start, i), event = events.find((e) => e.startDate <= d && d <= e.endDate), list = costs.filter((o) => o.due === d)
          return (
            <div key={d} className={cx('min-h-16 min-w-0 overflow-hidden rounded-lg border px-0.5 py-1.5 leading-snug lg:min-h-[88px] lg:rounded-xl lg:p-2', d === today ? 'border-primary bg-primary text-surface' : d === income ? 'border-soft bg-soft' : event ? 'border-amber-soft bg-amber-soft text-amber-ink' : d < today ? 'border-bg bg-bg text-muted' : 'border-line bg-white')}>
              <b className="text-[14px]">{dayOfMonth(d)}</b>
              {d === today && <span className="block"><span className="lg:hidden">Kini</span><span className="hidden lg:inline">Hari ini</span></span>}
              {d === income && <span className="block font-semibold text-primary"><span className="hidden lg:inline">Uang masuk</span><span className="lg:hidden">Masuk</span></span>}
              {event && !list.length && <span className="block truncate font-semibold">{event.name.split(' ')[0]}</span>}
              {list.slice(0, 2).map((o, k) => <span key={o.id} className={cx('items-center gap-1 truncate font-semibold max-lg:justify-center', k ? 'hidden lg:flex' : 'flex', d !== today && INK[o.source])}><i className={cx('hidden size-1.5 shrink-0 lg:block rounded-full', d === today ? 'bg-mint' : DOT[o.source])} />{rupiahShort(o.amount).slice(2)}</span>)}
              {list.length > 2 && <span className="hidden lg:block">+{list.length - 2} lagi</span>}{list.length > 1 && <span className="block lg:hidden">+{list.length - 1}</span>}
            </div>
          )
        })}
      </div>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {([['Rutin', DOT.routine], ['Akademik', DOT.academic], ['Organisasi', DOT.organization], ...(costs.some((o) => o.source === 'planned') ? [['Rencana beli', DOT.planned]] : [])] as const).map(([k, c]) => <span key={k} className="flex items-center gap-1.5"><i className={`size-2 rounded-full ${c}`} />{k}</span>)}
        <span className="flex items-center gap-1.5"><i className="h-2 w-3 rounded-sm bg-mint" />Uang masuk</span>
      </p>
    </div>
  )
}
