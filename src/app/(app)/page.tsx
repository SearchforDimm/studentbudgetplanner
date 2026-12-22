import { CalendarPlus, ChevronRight, HeartPulse, Lightbulb, Pencil, Plus, ShoppingBag, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { buttonClass } from '@/components/button-class'
import { CatatButton } from '@/components/catat'
import { ApplyLimit, IncomeDue } from '@/components/home-actions'
import { CATEGORY_ICON, SOURCE_LABEL } from '@/components/icons'
import { PageHeader } from '@/components/page-header'
import { ProjectionChart } from '@/components/projection-chart'
import { RunwayCard } from '@/components/runway-card'
import { Badge, Card, CardTitle, Progress, Row } from '@/components/bits'
import { categoryName } from '@/lib/categories'
import { getState, type State } from '@/lib/data'
import { fmtDay, fmtLong, fmtRange, fmtShort } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { SOURCE_NAME } from '@/lib/mutations'
import { computeProjection } from '@/lib/runway/runway'

export default async function Page() {
  const s = await getState()
  const due = s.next.nextDate <= s.today
  return (
    <>
      <PageHeader over={fmtLong(s.today)} title={`Halo, ${s.name}`} />
      {due && <IncomeDue key={s.next.id} source={s.next} name={SOURCE_NAME[s.next.kind]} today={s.today} />}
      <RunwayCard runway={s.runway} balance={s.balance} />
      {s.hasTransactions ? <Active s={s} /> : <Empty />}
    </>
  )
}

function Empty() {
  return (
    <>
      <Card className="text-center">
        <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-soft text-primary"><Pencil size={24} aria-hidden /></span>
        <CardTitle>Belum ada pengeluaran tercatat</CardTitle>
        <p className="mx-auto mt-2 mb-4 max-w-[34ch] text-muted">Catat pengeluaran pertamamu. Makin rajin mencatat, makin akurat prediksi daya tahan uangmu.</p>
        <CatatButton className="w-full">Catat pengeluaran pertama</CatatButton>
      </Card>
      <Card>
        <CardTitle className="mb-1">Coba juga</CardTitle>
        <Try href="/simulasi" icon={ShoppingBag} title="Simulasi sebelum beli" sub="Lihat efeknya ke batas harian" />
        <Try href="/rencana?tab=agenda" icon={CalendarPlus} title="Tambah agenda biaya" sub="Supaya uangnya sudah disisihkan" />
        <Try href="/simulasi?darurat=1" icon={HeartPulse} title="Cek kondisi darurat" sub="Kalau ada biaya mendadak, aman nggak?" />
      </Card>
    </>
  )
}
const Try = ({ href, icon, title, sub }: { href: string; icon: LucideIcon; title: string; sub: string }) => (
  <Link href={href} className="block border-t border-line first-of-type:border-t-0"><Row icon={icon} title={title} sub={sub} right={<ChevronRight size={18} aria-hidden />} /></Link>
)

function Active({ s }: { s: State }) {
  const r = s.runway
  const used = r.safeDailyLimit > 0 ? (r.spentToday / r.safeDailyLimit) * 100 : r.spentToday ? 100 : 0
  const tone = used > 100 ? 'over' : used >= 80 ? 'warn' : 'ok'
  const names = [...new Set(s.todayTx.map((t) => (t.note || categoryName(t.category!)).toLowerCase()))]
  const saving = r.avgDailySpend - r.safeDailyLimit
  return (
    <>
      <Card>
        <div className="flex items-end justify-between">
          <div><h2 className="text-[13px] font-medium tracking-normal">Batas aman hari ini</h2><p className="text-[28px] leading-tight font-extrabold tracking-tight">{rupiah(r.safeDailyLimit)}</p></div>
          <div className="text-right"><p className="text-[12px] text-muted">{tone === 'over' ? 'Lewat batas' : 'Sisa hari ini'}</p><p className={`text-[16px] font-bold ${tone === 'over' ? 'text-danger-ink' : tone === 'warn' ? 'text-amber-ink' : 'text-primary'}`}>{rupiah(tone === 'over' ? r.spentToday - r.safeDailyLimit : r.remainingToday)}</p></div>
        </div>
        <div className="my-3"><Progress value={used} tone={tone} label="Pemakaian batas hari ini" /></div>
        <p className="text-[13px] text-muted">{r.spentToday ? `Terpakai ${rupiah(r.spentToday)} · ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` +${names.length - 3}` : ''}` : 'Belum ada pengeluaran hari ini'}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3">
        <CatatButton className="px-2! text-[14px]!"><Plus size={18} aria-hidden />Catat pengeluaran</CatatButton>
        <Link href="/simulasi" className={buttonClass('soft', 'px-2! text-[14px]!')}><ShoppingBag size={18} aria-hidden />Coba beli sesuatu?</Link>
      </div>
      {r.freeAtStart > 0 && r.daysToIncome > 1 && (
        <Card>
          <div className="mb-3 flex items-baseline justify-between"><CardTitle>Proyeksi uang bebas</CardTitle><span className="text-[12px] text-muted">{fmtRange(s.today, r.nextIncomeDate)}</span></div>
          <ProjectionChart data={computeProjection(r, s.today)} runOut={r.runOutDate} showPattern={r.hasHistory} avg={r.avgDailySpend} dailyLimit={r.safeDailyLimit} />
        </Card>
      )}
      <Card className="pb-2!">
        <div className="mb-1 flex items-center gap-2"><CardTitle>Akan datang</CardTitle><Badge tone="warn">Radar</Badge><span className="ml-auto text-[12px] text-muted">{rupiah(r.reserved)} disisihkan</span></div>
        {s.upcoming.slice(0, 5).map((o) => {
          const soft = o.source !== 'routine', late = o.due < s.today
          return <Row key={o.id + o.due} icon={CATEGORY_ICON[o.category]} tone={soft ? 'warn' : 'ok'} title={o.name} right={rupiah(o.amount)}
            sub={`${late ? 'Terlambat, ' : ''}${fmtShort(o.due)} · ${o.source !== 'routine' ? SOURCE_LABEL[o.source] : { once: 'Sekali', weekly: 'Rutin mingguan', monthly: 'Rutin bulanan' }[o.recurrence]}`}
            subTone={late ? 'text-danger-ink' : soft ? 'text-amber-ink' : undefined} />
        })}
        {!s.upcoming.length && <p className="py-3 text-muted">Tidak ada biaya wajib sampai {fmtDay(r.nextIncomeDate)}.</p>}
        <Link href="/rencana?tab=agenda" className="flex min-h-11 items-center justify-center gap-1 border-t border-line text-[13px] font-semibold text-primary">Lihat Agenda Biaya{s.upcoming.length > 5 && ` (${s.upcoming.length})`}<ChevronRight size={16} aria-hidden /></Link>
      </Card>
      {(r.status === 'kurang' || s.period.override) && r.safeDailyLimit > 0 && (
        <section className="rounded-card bg-soft p-5">
          <div className="mb-3 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary text-surface"><Lightbulb size={18} aria-hidden /></span><CardTitle>{s.period.override ? `Batas ${rupiah(s.period.override)} aktif` : `Biar cukup sampai ${fmtDay(r.nextIncomeDate)}`}</CardTitle></div>
          <p className="mb-4">{s.period.override ? 'Batas harianmu tidak akan naik walaupun ada sisa, jadi uang lebihnya tersimpan.'
            : `Turunkan belanja ke ${rupiah(r.safeDailyLimit)}/hari${saving > 0 ? `, hemat ${rupiah(saving)} dari pola sekarang` : ''}.${s.topCategory ? ` Pengeluaran terbesarmu minggu ini: ${categoryName(s.topCategory).toLowerCase()}.` : ''}`}</p>
          <ApplyLimit limit={r.safeDailyLimit} on={!!s.period.override} />
        </section>
      )}
      <Link href="/riwayat" className="flex min-h-[52px] items-center gap-3 rounded-card border border-line bg-surface px-5 font-semibold">Riwayat transaksi<ChevronRight size={18} className="ml-auto" aria-hidden /></Link>
    </>
  )
}
