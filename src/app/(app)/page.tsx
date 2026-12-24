import { CalendarPlus, ChevronRight, HeartPulse, Lightbulb, Pencil, Plus, ShoppingBag, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { buttonClass } from '@/components/button-class'
import { CatatButton } from '@/components/catat'
import { ApplyLimit, IncomeDue } from '@/components/home-actions'
import { CATEGORY_ICON, SOURCE_LABEL } from '@/components/icons'
import { PageHeader } from '@/components/page-header'
import { ProjectionChart } from '@/components/projection-chart'
import { Reminders } from '@/components/reminders'
import { RunwayCard } from '@/components/runway-card'
import { Badge, Card, CardTitle, Progress, Row } from '@/components/bits'
import { requireUser } from '@/lib/auth'
import { categoryName, type Slug } from '@/lib/categories'
import { getState, loadHistory, loadWishes, type State, type Tx } from '@/lib/data'
import { addDays, fmtDay, fmtLong, fmtRange, fmtShort } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'
import { SOURCE_NAME } from '@/lib/mutations'
import { computeProjection } from '@/lib/runway/runway'

export default async function Page() {
  const s = await getState(), user = await requireUser()
  const { items, wishes } = await asUser(user.id, async (q) => ({ items: (await loadHistory(q, s.period, { all: true, limit: 5 })).items, wishes: await loadWishes(q) }))
  const due = s.next.nextDate <= s.today
  return (
    <>
      <PageHeader over={fmtLong(s.today)} title={`Halo, ${s.name}`} actions={<>
        <Link href="/simulasi" className={buttonClass('soft')}><ShoppingBag size={18} aria-hidden />Coba beli sesuatu?</Link>
        <CatatButton><Plus size={18} aria-hidden />Catat pengeluaran</CatatButton></>} />
      {due && <IncomeDue key={s.next.id} source={s.next} name={SOURCE_NAME[s.next.kind]} today={s.today} />}
      <Reminders s={s} wishes={wishes} />
      {s.hasTransactions ? <Active s={s} latest={items} /> : <><RunwayCard runway={s.runway} balance={s.balance} /><Empty /></>}
    </>
  )
}

function Empty() {
  return (
    <div className="space-y-4 xl:grid xl:grid-cols-2 xl:gap-5 xl:space-y-0">
      <Card className="text-center">
        <span className="mx-auto mb-4 grid size-16 place-items-center rounded-full bg-soft text-primary"><Pencil size={24} aria-hidden /></span>
        <CardTitle>Belum ada pengeluaran tercatat</CardTitle>
        <p className="mx-auto mt-2 mb-4 max-w-[34ch] text-muted">Catat pengeluaran pertamamu. Makin rajin mencatat, makin akurat prediksi daya tahan uangmu.</p>
        <CatatButton className="w-full">Catat pengeluaran pertama</CatatButton>
      </Card>
      <Card>
        <CardTitle className="mb-1">Coba juga</CardTitle>
        <Try href="/simulasi" icon={ShoppingBag} title="Simulasi sebelum beli" sub="Lihat efeknya ke batas harian" />
        <Try href="/rencana?tab=agenda#agenda" icon={CalendarPlus} title="Tambah agenda biaya" sub="Supaya uangnya sudah disisihkan" />
        <Try href="/simulasi?mode=darurat" icon={HeartPulse} title="Cek kondisi darurat" sub="Kalau ada biaya mendadak, aman nggak?" />
      </Card>
    </div>
  )
}
const Try = ({ href, icon, title, sub }: { href: string; icon: LucideIcon; title: string; sub: string }) => (
  <Link href={href} className="block border-t border-line first-of-type:border-t-0"><Row icon={icon} title={title} sub={sub} right={<ChevronRight size={18} aria-hidden />} /></Link>
)

function Active({ s, latest }: { s: State; latest: Tx[] }) {
  const r = s.runway
  const used = r.safeDailyLimit > 0 ? (r.spentToday / r.safeDailyLimit) * 100 : r.spentToday ? 100 : 0
  const tone = used > 100 ? 'over' : used >= 80 ? 'warn' : 'ok'
  const names = [...new Set(s.todayTx.map((t) => (t.note || categoryName(t.category!)).toLowerCase()))]
  const saving = r.avgDailySpend - r.safeDailyLimit
  const projection = r.freeAtStart > 0 && r.daysToIncome > 1, tip = (r.status === 'kurang' || s.period.override) && r.safeDailyLimit > 0
  const week = s.weeks.at(-1)!, cats = Object.entries(week.by).sort((a, b) => b[1] - a[1]) as [Slug, number][]
  return (
    <div className="grid gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-[1.9fr_1fr]">
      <RunwayCard runway={r} balance={s.balance} className="xl:row-span-2" />
      <Card className={tip ? '' : 'xl:row-span-2'}>
        <div className="flex items-end justify-between">
          <div><h2 className="text-[13px] font-medium tracking-normal">Batas aman hari ini</h2><p className="text-[28px] leading-tight font-extrabold tracking-tight">{rupiah(r.safeDailyLimit)}</p></div>
          <div className="text-right"><p className="text-[12px] text-muted">{tone === 'over' ? 'Lewat batas' : 'Sisa hari ini'}</p><p className={`text-[16px] font-bold ${tone === 'over' ? 'text-danger-ink' : tone === 'warn' ? 'text-amber-ink' : 'text-primary'}`}>{rupiah(tone === 'over' ? r.spentToday - r.safeDailyLimit : r.remainingToday)}</p></div>
        </div>
        <div className="my-3"><Progress value={used} tone={tone} label="Pemakaian batas hari ini" /></div>
        <p className="text-[13px] text-muted">{r.spentToday ? `Terpakai ${rupiah(r.spentToday)} · ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` +${names.length - 3}` : ''}` : 'Belum ada pengeluaran hari ini'}</p>
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <CatatButton className="px-2! text-[14px]!"><Plus size={18} aria-hidden />Catat pengeluaran</CatatButton>
        <Link href="/simulasi" className={buttonClass('soft', 'px-2! text-[14px]!')}><ShoppingBag size={18} aria-hidden />Coba beli sesuatu?</Link>
      </div>
      {projection && (
        <Card className="xl:col-start-1 xl:row-start-3">
          <div className="mb-3 flex items-baseline justify-between"><CardTitle>Proyeksi uang bebas</CardTitle><span className="text-[12px] text-muted">{fmtRange(s.today, r.nextIncomeDate)}</span></div>
          <ProjectionChart data={computeProjection(r, s.today)} runOut={r.runOutDate} showPattern={r.hasHistory} avg={r.avgDailySpend} dailyLimit={r.safeDailyLimit} agenda={[...new Set(s.upcoming.map((o) => o.due))].filter((d) => d >= s.today)} />
        </Card>
      )}
      <Card className={`pb-2! ${projection ? 'xl:col-start-2 xl:row-start-3' : 'xl:col-span-2'}`}>
        <div className="mb-1 flex flex-wrap items-center gap-x-2"><CardTitle className="whitespace-nowrap">Akan datang</CardTitle><Badge tone="warn">Radar</Badge><span className="ml-auto text-[12px] text-muted">{rupiah(r.reserved)} disisihkan</span></div>
        {s.upcoming.slice(0, 5).map((o) => {
          const soft = o.source !== 'routine', late = o.due < s.today
          return <Row key={o.id + o.due} icon={CATEGORY_ICON[o.category]} tone={soft ? 'warn' : 'ok'} title={o.name} right={rupiah(o.amount)}
            sub={`${late ? 'Terlambat, ' : ''}${fmtShort(o.due)} · ${o.source !== 'routine' ? SOURCE_LABEL[o.source] : { once: 'Sekali', weekly: 'Rutin mingguan', monthly: 'Rutin bulanan' }[o.recurrence]}`}
            subTone={late ? 'text-danger-ink' : soft ? 'text-amber-ink' : undefined} />
        })}
        {!s.upcoming.length && <p className="py-3 text-muted">Tidak ada biaya wajib sampai {fmtDay(r.nextIncomeDate)}.</p>}
        <Link href="/rencana?tab=agenda#agenda" className="flex min-h-11 items-center justify-center gap-1 border-t border-line text-[13px] font-semibold text-primary">Lihat Agenda Biaya{s.upcoming.length > 5 && ` (${s.upcoming.length})`}<ChevronRight size={16} aria-hidden /></Link>
      </Card>
      {tip && (
        <section className="rounded-card bg-soft p-5 xl:col-start-2 xl:row-start-2">
          <div className="mb-3 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-full bg-primary text-surface"><Lightbulb size={18} aria-hidden /></span><CardTitle>{s.period.override ? `Batas ${rupiah(s.period.override)} aktif` : `Biar cukup sampai ${fmtDay(r.nextIncomeDate)}`}</CardTitle></div>
          <p className="mb-4">{s.period.override ? 'Batas harianmu tidak akan naik walaupun ada sisa, jadi uang lebihnya tersimpan.'
            : `Turunkan belanja ke ${rupiah(r.safeDailyLimit)}/hari${saving > 0 ? `, hemat ${rupiah(saving)} dari pola sekarang` : ''}.${s.topCategory ? ` Pengeluaran terbesarmu minggu ini: ${categoryName(s.topCategory).toLowerCase()}.` : ''}`}</p>
          <ApplyLimit limit={r.safeDailyLimit} on={!!s.period.override} />
        </section>
      )}
      <Link href="/riwayat" className="flex min-h-[52px] items-center gap-3 rounded-card border border-line bg-surface px-5 font-semibold lg:hidden">Riwayat transaksi<ChevronRight size={18} className="ml-auto" aria-hidden /></Link>
      <Link href="/tabungan" className="flex min-h-[52px] items-center gap-3 rounded-card border border-line bg-surface px-5 font-semibold lg:hidden">Tabungan & dana darurat<ChevronRight size={18} className="ml-auto" aria-hidden /></Link>
      <div className="hidden gap-5 *:min-w-0 lg:grid lg:grid-cols-2 xl:col-span-2">
        <Card>
          <div className="mb-3 flex items-baseline justify-between"><CardTitle>Minggu ini per kategori</CardTitle><span className="text-[13px] text-muted">{fmtRange(week.start, week.end)} · {rupiah(week.total)}</span></div>
          <ul className="space-y-3">{cats.slice(0, 5).map(([slug, v]) => (
            <li key={slug}><div className="mb-1.5 flex justify-between font-semibold"><span>{categoryName(slug)}</span><span>{rupiah(v)}</span></div>
              <Progress value={(v / cats[0][1]) * 100} label={`${categoryName(slug)} dibanding kategori terbesar`} tone={slug === s.riser ? 'warn' : 'ok'} /></li>
          ))}</ul>
          <p className="mt-4 text-[13px] text-muted">{!cats.length ? 'Belum ada pengeluaran minggu ini.' : s.riser ? `${categoryName(s.riser)} naik paling cepat minggu ini, ditandai oker.` : 'Tidak ada kategori yang naik dari minggu lalu.'}</p>
        </Card>
        <Card className="flex flex-col pb-2!">
          <div className="mb-1 flex items-baseline justify-between"><CardTitle>Transaksi terakhir</CardTitle><span className="text-[13px] text-muted">Hari ini {rupiah(-r.spentToday)}</span></div>
          {latest.map((t) => {
            const kind = t.category ? categoryName(t.category) : 'Pemasukan'
            const day = t.day === s.today ? 'hari ini' : t.day === addDays(s.today, -1) ? 'kemarin' : fmtShort(t.day)
            return <Row key={t.id} title={t.note || kind} sub={`${kind} · ${day} ${t.time}`} right={<span className={t.type === 'income' ? 'text-primary' : ''}>{t.type === 'income' ? '+' : ''}{rupiah(t.type === 'income' ? t.amount : -t.amount)}</span>} />
          })}
          <Link href="/riwayat" className="mt-auto flex min-h-11 items-center justify-center border-t border-line text-[13px] font-semibold text-primary">Lihat semua riwayat</Link>
        </Card>
      </div>
    </div>
  )
}
