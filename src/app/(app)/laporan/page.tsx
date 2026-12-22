import { Lightbulb } from 'lucide-react'
import type { Metadata } from 'next'
import { DailyVsLimitChart } from '@/components/daily-chart'
import { PageHeader } from '@/components/page-header'
import { PeriodPicker } from '@/components/period-picker'
import { CATEGORY_ICON } from '@/components/icons'
import { Card, CardTitle, IconTile } from '@/components/bits'
import { requireUser } from '@/lib/auth'
import { CATEGORIES, categoryName } from '@/lib/categories'
import { getState, loadReport, periodDays } from '@/lib/data'
import { fmtRange } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'
import { buildInsights, type ReportFacts } from '@/lib/runway/insights'

export const metadata: Metadata = { title: 'Laporan' }

export default async function Page({ searchParams }: PageProps<'/laporan'>) {
  const wanted = (await searchParams).periode
  const s = await getState(), user = await requireUser()
  const { periods, current: c, previous, isRunning } = await asUser(user.id, (q) => loadReport(q, s.today, typeof wanted === 'string' ? wanted : undefined))
  // Batas aman tidak disimpan per hari; periode lama memakai jatah rata-rata dari anggarannya.
  const limit = isRunning ? s.runway.safeDailyLimit : Math.floor(c.categories.filter((x) => x.slug !== 'laundry' && x.slug !== 'iuran').reduce((a, x) => a + x.limit, 0) / periodDays(c.period))
  const over = c.daily.filter((d) => d.spent > limit).length
  const net = c.totalIn - c.totalOut
  const top = Math.max(1, ...c.categories.map((x) => x.spent))
  const insights = buildInsights(c satisfies ReportFacts, previous)
  return (
    <>
      <PageHeader title="Laporan" under={fmtRange(c.period.startDate, c.period.endDate)} />
      {periods.length > 1 && <PeriodPicker value={c.period.id} periods={periods.map((p, i) => ({ id: p.id, label: fmtRange(p.startDate, p.endDate) + (i === 0 ? ' (berjalan)' : '') }))} />}
      <section aria-label="Ringkasan" className="rounded-card bg-primary p-5 text-surface">
        <h2 className="text-[13px] font-medium tracking-normal">Total keluar</h2>
        <p className="text-[34px] leading-tight font-extrabold tracking-tight">{rupiah(c.totalOut)}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-white/15 pt-4">
          {([['Uang masuk', rupiah(c.totalIn)], ['Selisih', `${net > 0 ? '+' : ''}${rupiah(net)}`], ['Rata-rata/hari', rupiah(Math.round(c.totalOut / c.days))], [isRunning ? 'Saldo sekarang' : 'Sisa anggaran', rupiah(isRunning ? s.balance : c.period.budgetTotal - c.totalOut)]] as const).map(([k, v]) => <div key={k}><dt className="text-[12px] text-[#dde6df]">{k}</dt><dd className="text-[16px] font-bold">{v}</dd></div>)}
        </dl>
      </section>
      {c.totalOut === 0 ? <Card className="text-center"><CardTitle>Belum ada pengeluaran di periode ini</CardTitle><p className="mt-1 text-muted">Grafik dan ringkasan kategori muncul setelah kamu mencatat.</p></Card> : (
        <>
          {insights.length > 0 && (
            <section className="rounded-card bg-soft p-5"><CardTitle className="mb-2 flex items-center gap-2"><Lightbulb size={18} aria-hidden />Yang menarik</CardTitle>
              <ul className="space-y-1.5">{insights.map((t) => <li key={t}>{t}</li>)}</ul>
              {!previous && <p className="mt-2 text-[13px] text-muted">Perbandingan muncul setelah periode ini selesai.</p>}</section>
          )}
          <Card>
            <CardTitle className="mb-3">Per kategori</CardTitle>
            <ul className="space-y-4">
              {c.categories.filter((x) => x.spent > 0).map((x) => (
                <li key={x.slug} className="flex items-center gap-3"><IconTile icon={CATEGORY_ICON[x.slug]} />
                  <div className="min-w-0 flex-1"><div className="mb-1.5 flex justify-between gap-2"><span className="truncate font-semibold">{categoryName(x.slug)}</span><span className="shrink-0"><b>{rupiah(x.spent)}</b> <span className="text-[12px] text-muted">{Math.round((x.spent / c.totalOut) * 100)}%</span></span></div>
                    <div className="h-2" aria-hidden><div className="h-full rounded-r bg-primary" style={{ width: `${Math.max(1, (x.spent / top) * 100)}%` }} /></div></div></li>
              ))}
            </ul>
            {c.categories.filter((x) => x.spent > 0).length < CATEGORIES.length && <p className="mt-4 text-[12px] text-muted">Kategori tanpa pengeluaran tidak ditampilkan.</p>}
          </Card>
          <Card>
            <CardTitle>Belanja per hari</CardTitle>
            <p className="mb-3 text-[13px] text-muted">{over ? `${over} dari ${c.days} hari melewati ${isRunning ? 'batas aman saat ini' : 'jatah rata-rata'}.` : 'Tidak ada hari yang melewati batas.'} Kebutuhan wajib tidak dihitung.</p>
            <DailyVsLimitChart data={c.daily} limit={limit} limitName={isRunning ? 'Batas aman' : 'Jatah rata-rata'} />
          </Card>
        </>
      )}
    </>
  )
}
