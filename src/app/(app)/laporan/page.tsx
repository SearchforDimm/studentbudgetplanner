import { Lightbulb } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { DailyVsLimitChart } from '@/components/daily-chart'
import { ExportMenu } from '@/components/export-menu'
import { PageHeader } from '@/components/page-header'
import { PeriodPicker } from '@/components/period-picker'
import { CategoryDonut, TrendBars } from '@/components/report-charts'
import { CATEGORY_ICON } from '@/components/icons'
import { Badge, Card, CardTitle, IconTile, cx } from '@/components/bits'
import { requireUser } from '@/lib/auth'
import { CATEGORIES, categoryName } from '@/lib/categories'
import { getState, loadReport, periodDays, type Range } from '@/lib/data'
import { diffDays, fmtDay, fmtRange } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'
import { categoryUsage } from '@/lib/runway/budget'
import { buildHabits, buildInsights, type ReportFacts } from '@/lib/runway/insights'
import { groupWeeks } from '@/lib/runway/weeks'

export const metadata: Metadata = { title: 'Laporan' }
const RANGES = [['minggu', 'Minggu ini'], ['periode', 'Periode ini'], ['3bulan', '3 bulan']] as const

export default async function Page({ searchParams }: PageProps<'/laporan'>) {
  const p = await searchParams
  const range: Range = p.rentang === 'minggu' || p.rentang === '3bulan' ? p.rentang : 'periode'
  const s = await getState(), user = await requireUser()
  const { periods, period, current: c, previous, isRunning } = await asUser(user.id, (q) => loadReport(q, s.today, typeof p.periode === 'string' ? p.periode : undefined, range))
  // Batas aman tidak disimpan per hari; periode lama memakai jatah rata-rata dari anggarannya.
  const limit = isRunning ? s.runway.safeDailyLimit : Math.floor(c.categories.filter((x) => x.slug !== 'laundry' && x.slug !== 'iuran').reduce((a, x) => a + x.limit, 0) / periodDays(period))
  const over = c.daily.filter((d) => d.spent > limit).length
  const net = c.totalIn - c.totalOut, left = c.budget - c.totalOut
  const spentCats = c.categories.filter((x) => x.spent > 0), top = spentCats[0]
  const insights = buildInsights(c satisfies ReportFacts, previous, range === 'minggu' ? 'minggu' : 'periode')
  const weeks = isRunning && range !== '3bulan' ? s.weeks : groupWeeks(c.spend, c.start, c.end)
  const bars = range === '3bulan'
    ? periods.slice(0, 3).reverse().map((x) => { const end = x.endDate < s.today ? x.endDate : s.today; return { label: fmtRange(x.startDate, end), avg: c.spend.reduce((a, d) => a + (d.day >= x.startDate && d.day <= end ? d.spent : 0), 0) / (diffDays(x.startDate, end) + 1) } })
    : weeks.map((w) => ({ label: fmtRange(w.start, w.end), avg: w.total / w.days }))
  const last = bars.at(-1)!, gap = Math.round((last.avg - limit) / 1000) * 1000
  const habits = buildHabits({ weeks, adaptive: isRunning ? s.adaptive : null, small: c.small, totalOut: c.totalOut })
  const waiting = isRunning ? s.usage.filter((u) => !u.spent && u.nextDue) : []
  const rangeLabel = fmtRange(c.start, isRunning && range === 'periode' ? period.endDate : c.end)
  const name = range === 'minggu' ? 'Minggu' : range === '3bulan' ? '3 periode terakhir,' : 'Periode'
  return (
    <>
      <PageHeader title={<><span className="lg:hidden">Laporan</span><span className="hidden lg:inline">Laporan & Ringkasan</span></>}
        under={<>{name} {rangeLabel}{isRunning && range === 'periode' && ` · hari ke-${c.days}`}</>} actions={<ExportMenu from={c.start} to={c.end} label={`${name} ${rangeLabel}`} />} />
      <div className="space-y-4 lg:flex lg:items-center lg:gap-3 lg:space-y-0 print:hidden">
        <nav aria-label="Rentang laporan" className="flex gap-1 rounded-btn bg-segment p-1">
          {RANGES.map(([k, label]) => <Link key={k} href={k === 'periode' ? '/laporan' : `/laporan?rentang=${k}`} scroll={false} aria-current={range === k ? 'page' : undefined} className={cx('grid min-h-11 flex-1 place-items-center rounded-[11px] px-4 font-semibold whitespace-nowrap', range === k ? 'bg-surface text-primary shadow-sm' : 'text-muted')}>{label}</Link>)}
        </nav>
        {range === 'periode' && periods.length > 1 && <div className="lg:w-72"><PeriodPicker value={period.id} periods={periods.map((x, i) => ({ id: x.id, label: fmtRange(x.startDate, x.endDate) + (i === 0 ? ' (berjalan)' : '') }))} /></div>}
      </div>

      <section aria-label="Ringkasan" className="rounded-card bg-primary p-5 text-surface lg:hidden print:hidden">
        <h2 className="text-[13px] font-medium tracking-normal">Total keluar</h2>
        <p className="text-[34px] leading-tight font-extrabold tracking-tight">{rupiah(c.totalOut)}</p>
        <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4 border-t border-white/15 pt-4">
          {([['Uang masuk', rupiah(c.totalIn)], ['Selisih', `${net > 0 ? '+' : ''}${rupiah(net)}`], ['Rata-rata/hari', rupiah(Math.round(c.totalOut / c.days))], [isRunning ? 'Saldo sekarang' : 'Sisa anggaran', rupiah(isRunning ? s.balance : left)]] as const).map(([k, v]) => <div key={k}><dt className="text-[12px] text-[#dde6df]">{k}</dt><dd className="text-[16px] font-bold">{v}</dd></div>)}
        </dl>
      </section>
      <dl className="hidden grid-cols-2 gap-4 lg:grid xl:grid-cols-4 print:grid">
        <Fact k="Terpakai" v={rupiah(c.totalOut)} sub={c.budget ? `${Math.round((c.totalOut / c.budget) * 100)}% dari anggaran ${rupiah(c.budget)}` : 'Tanpa anggaran'} main />
        <Fact k="Rata-rata harian" v={rupiah(Math.round(c.totalOut / c.days))} sub={isRunning && s.weekAvg !== null ? `7 hari terakhir ±${rupiah(s.weekAvg)}` : `Selama ${c.days} hari`} warn={isRunning && s.runway.status === 'kurang'} />
        <Fact k="Kategori terboros" v={top ? categoryName(top.slug) : 'Belum ada'} sub={top ? `${rupiah(top.spent)} · ${Math.round((top.spent / c.totalOut) * 100)}% dari total` : 'Catat dulu pengeluaranmu'} />
        <Fact k={left < 0 ? 'Lewat anggaran' : 'Sisa anggaran'} v={rupiah(Math.abs(left))} sub={isRunning && range === 'periode' && s.runway.reserved ? `${rupiah(s.runway.reserved)} sudah untuk agenda biaya` : `Uang masuk ${rupiah(c.totalIn)}`} />
      </dl>

      {c.totalOut === 0 ? <Card className="text-center"><CardTitle>Belum ada pengeluaran di rentang ini</CardTitle><p className="mt-1 text-muted">Grafik dan ringkasan kategori muncul setelah kamu mencatat.</p></Card> : (
        <>
          <div className="space-y-4 lg:hidden print:hidden">
            {insights.length > 0 && (
              <section className="rounded-card bg-soft p-5"><CardTitle className="mb-2 flex items-center gap-2"><Lightbulb size={18} aria-hidden />Yang menarik</CardTitle>
                <ul className="space-y-1.5">{insights.map((t) => <li key={t}>{t}</li>)}</ul>
                {!previous && range === 'periode' && <p className="mt-2 text-[13px] text-muted">Perbandingan muncul setelah periode ini selesai.</p>}</section>
            )}
            <Card>
              <CardTitle className="mb-3">Per kategori</CardTitle>
              <ul className="space-y-4">
                {spentCats.map((x) => (
                  <li key={x.slug} className="flex items-center gap-3"><IconTile icon={CATEGORY_ICON[x.slug]} />
                    <div className="min-w-0 flex-1"><div className="mb-1.5 flex justify-between gap-2"><span className="truncate font-semibold">{categoryName(x.slug)}</span><span className="shrink-0"><b>{rupiah(x.spent)}</b> <span className="text-[12px] text-muted">{Math.round((x.spent / c.totalOut) * 100)}%</span></span></div>
                      <div className="h-2" aria-hidden><div className="h-full rounded-r bg-primary" style={{ width: `${Math.max(1, (x.spent / top.spent) * 100)}%` }} /></div></div></li>
                ))}
              </ul>
              {spentCats.length < CATEGORIES.length && <p className="mt-4 text-[12px] text-muted">Kategori tanpa pengeluaran tidak ditampilkan.</p>}
            </Card>
            <Card>
              <CardTitle>Belanja per hari</CardTitle>
              <p className="mb-3 text-[13px] text-muted">{over ? `${over} dari ${c.days} hari melewati ${isRunning ? 'batas aman saat ini' : 'jatah rata-rata'}.` : 'Tidak ada hari yang melewati batas.'} Kebutuhan wajib tidak dihitung.</p>
              <DailyVsLimitChart data={c.daily} limit={limit} limitName={isRunning ? 'Batas aman' : 'Jatah rata-rata'} />
            </Card>
            <ExportMenu from={c.start} to={c.end} label={`${name} ${rangeLabel}`} className="w-full" />
          </div>

          <div className="hidden gap-5 *:min-w-0 lg:grid xl:grid-cols-2 print:grid">
            <Card>
              <div className="mb-5 flex items-baseline justify-between"><CardTitle>Pengeluaran per kategori</CardTitle><span className="text-[13px] text-muted">{fmtRange(c.start, c.end)}</span></div>
              <CategoryDonut items={spentCats} total={c.totalOut} />
            </Card>
            <Card>
              <div className="flex items-baseline justify-between"><CardTitle>{range === '3bulan' ? 'Tren per periode' : 'Tren mingguan'}</CardTitle><span className="text-[13px] text-muted">rata-rata per hari</span></div>
              <TrendBars bars={bars} limit={isRunning ? limit : null} />
              {isRunning && <p className="mt-3 text-muted">{gap > 0 ? `Belanja harian terakhirmu ${rupiah(gap)} di atas batas aman${s.runway.runOutDate ? `, itu sebabnya uangmu diperkirakan habis ${fmtDay(s.runway.runOutDate)}` : ''}.` : 'Belanja harian terakhirmu masih di dalam batas aman.'} Kebutuhan wajib tidak dihitung.</p>}
            </Card>
          </div>
          <div className="hidden items-start gap-5 *:min-w-0 lg:grid xl:grid-cols-[1fr_1.8fr] print:grid">
            <section className="rounded-card bg-soft p-5">
              <CardTitle className="mb-3">Pola kebiasaan</CardTitle>
              <div className="space-y-3">
                {habits.map((h) => <div key={h.title} className="rounded-btn bg-surface p-3.5"><p className="font-bold">{h.title}</p><p className="text-[13px] text-muted">{h.text}</p>{h.href && <Link href={h.href} className="inline-flex min-h-8 items-center text-[13px] font-semibold text-primary print:hidden">Lihat Adaptive Budget</Link>}</div>)}
                {insights.slice(1).map((t) => <p key={t} className="rounded-btn bg-surface p-3.5 text-[13px]">{t}</p>)}
              </div>
            </section>
            <Card>
              <div className="mb-3 flex items-baseline justify-between"><CardTitle>{range === 'minggu' ? 'Laporan minggu ini' : range === '3bulan' ? 'Laporan 3 bulan' : 'Laporan bulanan'}</CardTitle><span className="text-[13px] text-muted print:hidden">Bisa diekspor ke PDF atau CSV</span></div>
              <table className="w-full tabular-nums">
                <thead><tr className="text-[13px] text-muted"><th className="py-2 text-left font-medium">Kategori</th><th className="py-2 text-right font-medium">Terpakai</th><th className="py-2 text-right font-medium">Batas</th><th className="py-2 text-right font-medium">% total</th><th className="py-2 text-right font-medium">Status</th></tr></thead>
                <tbody>{spentCats.map((x) => {
                  const u = categoryUsage({ ...x, reserved: 0, nextDue: null })
                  return <tr key={x.slug} className="border-t border-line"><th scope="row" className="py-2.5 text-left font-medium">{categoryName(x.slug)}</th><td className="py-2.5 text-right">{rupiah(x.spent)}</td><td className="py-2.5 text-right text-muted">{rupiah(x.limit)}</td><td className="py-2.5 text-right">{Math.round((x.spent / c.totalOut) * 100)}%</td><td className="py-2.5 text-right">{u.level === 'ok' ? <span className="px-2.5 text-[13px]">{u.badge}</span> : <Badge tone={u.level}>{u.badge}</Badge>}</td></tr>
                })}</tbody>
                <tfoot><tr className="border-t border-line font-bold"><th scope="row" className="py-3 text-left">Total</th><td className="py-3 text-right">{rupiah(c.totalOut)}</td><td className="py-3 text-right text-muted">{rupiah(spentCats.reduce((a, x) => a + x.limit, 0))}</td><td className="py-3 text-right">100%</td><td /></tr></tfoot>
              </table>
              {range === 'minggu' && <p className="mt-2 text-[13px] text-muted">Batas mingguan adalah bagian {Math.min(7, periodDays(period))} hari dari batas periode ini.</p>}
              {range === 'periode' && waiting.length > 0 && <p className="mt-2 text-[13px] text-muted">Belum terpakai karena belum jatuh tempo: {waiting.map((u) => `${categoryName(u.slug)} (${fmtDay(u.nextDue!)})`).join(', ')}.</p>}
            </Card>
          </div>
        </>
      )}
    </>
  )
}
const Fact = ({ k, v, sub, main, warn }: { k: string; v: string; sub: string; main?: boolean; warn?: boolean }) => (
  <div className={`rounded-card border px-5 py-4 ${main ? 'border-primary bg-primary text-surface' : 'border-line bg-surface'}`}><dt className="text-[13px]">{k}</dt><dd><span className="block truncate text-[25px] leading-snug font-extrabold tracking-tight">{v}</span><span className={`text-[13px] ${main ? 'text-[#dde6df]' : warn ? 'text-danger-ink' : 'text-muted'}`}>{sub}</span></dd></div>
)
