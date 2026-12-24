import { TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { AddObligation, Agenda } from '@/components/agenda'
import { AdaptiveButton, AlertToggles, CategoryLimits, SplitCalculator } from '@/components/budget'
import { PageHeader } from '@/components/page-header'
import { Card, Progress, cx } from '@/components/bits'
import { getState, type State } from '@/lib/data'
import { addDays, dayOfMonth, fmtRange, weekday } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { SOURCE_NAME } from '@/lib/mutations'

export const metadata: Metadata = { title: 'Rencana' }

export default async function Page({ searchParams }: PageProps<'/rencana'>) {
  const s = await getState()
  const agenda = (await searchParams).tab === 'agenda'
  return (
    <>
      <PageHeader title="Rencana" under={<>Periode {fmtRange(s.period.startDate, s.period.endDate)}<span className="hidden lg:inline"> · {SOURCE_NAME[s.primary.kind].toLowerCase()} {rupiah(s.primary.amount)}</span></>} actions={<AddObligation />} />
      <nav aria-label="Bagian rencana" className="flex gap-1 rounded-btn bg-segment p-1 lg:hidden">
        {([['/rencana', 'Anggaran', !agenda], ['/rencana?tab=agenda', 'Agenda Biaya', agenda]] as const).map(([href, label, on]) => (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={cx('grid min-h-11 flex-1 place-items-center rounded-[11px] font-semibold', on ? 'bg-surface text-primary shadow-sm' : 'text-muted')}>{label}</Link>
        ))}
      </nav>
      <div className={agenda ? 'hidden lg:block' : ''}><Budget s={s} /></div>
      <section id="agenda" aria-label="Agenda biaya" className={`scroll-mt-96 space-y-4 lg:scroll-mt-6 lg:space-y-5 ${agenda ? '' : 'hidden lg:block'}`}>
        <Agenda residence={s.profile.residence} today={s.today} until={s.next.nextDate} upcoming={s.upcoming} obligations={s.obligations.filter((o) => !o.done)} events={s.events} reserved={s.runway.reserved} />
      </section>
    </>
  )
}

function Budget({ s }: { s: State }) {
  const total = s.period.budgetTotal, spent = s.usage.reduce((a, u) => a + u.spent, 0)
  const pct = total ? Math.round((spent / total) * 100) : 0
  return (
    <div className="grid gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-[1.9fr_1fr]">
      <div className={`grid gap-4 *:min-w-0 lg:gap-5 xl:col-span-2 ${s.adaptive ? 'xl:grid-cols-[1fr_1.54fr]' : ''}`}>
      <div className="space-y-4 lg:space-y-5 xl:rounded-card xl:bg-primary xl:p-6 xl:text-surface">
      <section aria-label="Anggaran periode ini" className="rounded-card bg-primary p-5 text-surface xl:p-0">
        <h2 className="text-[13px] font-medium tracking-normal">Anggaran periode ini</h2>
        <div className="flex items-end justify-between"><p className="text-[28px] font-extrabold tracking-tight">{rupiah(total)}</p><p className="pb-1.5 text-[13px]">Terpakai {pct}%</p></div>
        <div className="my-3"><Progress value={pct} label="Anggaran terpakai" fill={spent > total ? 'bg-danger-light' : 'bg-mint'} track="bg-white/20" /></div>
        <div className="flex justify-between text-[13px] text-[#dde6df]"><span>Terpakai {rupiah(spent)}</span><span>{spent > total ? 'Lewat' : 'Sisa'} {rupiah(Math.abs(total - spent))}</span></div>
      </section>
      <SplitCalculator key={`${total}-${s.period.preset}`} total={total} preset={s.period.preset} limits={s.usage.map((u) => ({ slug: u.slug, limit: u.limit }))} />
      </div>
      <div className="hidden xl:contents"><Adaptive s={s} /></div>
      </div>
      <CategoryLimits usage={s.usage} />
      <div className="xl:self-start"><AlertToggles alerts={s.alerts} /></div>
      <div className="xl:hidden"><Adaptive s={s} /></div>
    </div>
  )
}

function Adaptive({ s }: { s: State }) {
  const a = s.adaptive, on = !!s.period.adaptiveRatio
  if (!a) return on ? <Card><AdaptiveButton on /></Card> : null
  const bars = Array.from({ length: Math.min(a.daysLeft, 14) }, (_, i) => { const d = addDays(s.today, i); return { d, busy: s.busyDays.includes(weekday(d)) } })
  const top = Math.max(a.busyLimit, a.lightLimit)
  return (
    <section className="rounded-card bg-soft p-5 xl:p-6">
      <div className="mb-3 flex items-center gap-3"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary text-surface"><TrendingUp size={18} aria-hidden /></span><div><h2 className="text-[16px] font-bold lg:text-[18px]">Adaptive Budget</h2><p className="text-[12px]">Saran dari pola 4 minggu terakhir</p></div>
        <div className="ml-auto hidden xl:block"><AdaptiveButton on={on} /></div></div>
      <p>Pengeluaran makanmu lebih tinggi di hari kuliah penuh (rata-rata {rupiah(a.busyAvg)}) dibanding hari lain ({rupiah(a.lightAvg)}). Batas harian bisa mengikuti pola itu, totalnya tetap sama.</p>
      <div className="mt-4 xl:grid xl:grid-cols-[1fr_1.7fr] xl:gap-3">
        <dl className="mb-4 grid grid-cols-2 gap-3 xl:mb-0 xl:grid-cols-1">
          <Stat k="Hari kuliah penuh" v={rupiah(a.busyLimit)} n={a.busyCount} /><Stat k="Hari ringan & akhir pekan" v={rupiah(a.lightLimit)} n={a.lightCount} />
        </dl>
        <div className="rounded-btn bg-surface p-3 xl:flex xl:flex-col xl:p-4" role="img" aria-label={`Batas per hari: ${rupiah(a.busyLimit)} di hari kuliah penuh, ${rupiah(a.lightLimit)} di hari ringan`}>
          <div className="flex h-14 items-end gap-0.5 xl:h-auto xl:min-h-24 xl:flex-1 xl:gap-1.5">{bars.map((b) => <span key={b.d} className={`flex-1 rounded-t ${b.busy ? 'bg-primary' : 'bg-mint'}`} style={{ height: `${((b.busy ? a.busyLimit : a.lightLimit) / top) * 100}%` }} />)}</div>
          <div className="mt-1.5 flex gap-0.5 text-center text-[11px] xl:gap-1.5">{bars.map((b) => <span key={b.d} className="flex-1">{dayOfMonth(b.d)}</span>)}</div>
        </div>
      </div>
      <p className="mt-4 text-[13px] font-semibold">Total {a.daysLeft} hari: {a.busyCount}×{rupiah(a.busyLimit)} + {a.lightCount}×{rupiah(a.lightLimit)} = {rupiah(a.busyCount * a.busyLimit + a.lightCount * a.lightLimit)}</p>
      <div className="mt-4 xl:hidden"><AdaptiveButton on={on} /></div>
    </section>
  )
}
const Stat = ({ k, v, n }: { k: string; v: string; n: number }) => <div className="rounded-btn bg-surface p-3.5"><dt className="text-[12px]">{k}</dt><dd><span className="block text-[18px] font-extrabold">{v}</span><span className="text-[12px]">{n} hari</span></dd></div>
