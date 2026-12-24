'use client'

import { Bell, Bookmark, Minus, Plus } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { addWish, saveObligation } from '@/app/actions'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import type { Wish } from '@/lib/data'
import { diffDays, fmtDay, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { RunwayInput } from '@/lib/runway/runway'
import { compareOptions, type Options } from '@/lib/runway/simulate'
import { buttonClass } from './button-class'
import { CatatButton } from './catat'
import { AmountInput, Badge, Button, Card, CardTitle, Chip, Field, Select, cx, inputClass, type Tone } from './ui'
import { useAction } from './use-action'

type Pick = Options['best']
const RISK = { aman: ['ok', 'Aman'], 'hati-hati': ['warn', 'Hati-hati'], berisiko: ['over', 'Berisiko'] } as const

export function Simulator({ input, usage, next, initial, wishes, stressDaily }: {
  input: RunwayInput; usage: { slug: Slug; spent: number; limit: number }[]; next: { amount: number; recurrenceDay: number }; initial: { price: number; name: string }; wishes: Wish[]; stressDaily: number
}) {
  const [v, setV] = useState({ name: initial.name, full: initial.price, people: 1, category: wishes.find((w) => w.name === initial.name)?.category ?? 'pribadi' as Slug })
  const [picked, setPicked] = useState<Pick | null>(null)
  // Pilihan mengikuti saran lagi setiap kali harganya berubah.
  const set = (p: Partial<typeof v>) => { setV({ ...v, ...p }); setPicked(null) }
  const price = Math.ceil(v.full / v.people)
  const r = price > 0 ? compareOptions({ ...input, price, nextIncomeAmount: next.amount, recurrenceDay: next.recurrenceDay }) : null
  const free = input.balance - input.reserved
  return (
    <div className="grid items-start gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-[1fr_1.9fr]">
      <div className="xl:space-y-5">
        <Card className="space-y-4">
          <CardTitle>Mau beli apa?</CardTitle>
          <Field label="Nama barang (opsional)"><input value={v.name} maxLength={80} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Sepatu" className={inputClass} /></Field>
          <Field label="Harga"><AmountInput value={v.full} onChange={(full) => set({ full })} className="text-[24px]! font-extrabold!" /></Field>
          <p className="flex justify-between gap-3 rounded-btn bg-hint px-4 py-3"><span className="text-muted">Diambil dari uang bebas</span><b>{rupiah(free)}</b></p>
          <details className="group rounded-btn border border-line px-4">
            <summary className="flex min-h-11 cursor-pointer items-center justify-between text-[13px] font-semibold text-primary">Kategori & patungan<Plus size={16} className="transition-transform group-open:rotate-45" aria-hidden /></summary>
            <div className="space-y-4 pb-4">
              <Field label="Kategori"><Select value={v.category} onChange={(e) => setV({ ...v, category: e.target.value as Slug })}>{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[13px] font-medium">Patungan</p><p className="text-[12px] text-muted" aria-live="polite">{v.people === 1 ? 'Bayar sendiri' : `Dibagi ${v.people} orang, bagianmu ${rupiah(price)}`}</p></div>
                <div className="flex gap-2">{([[-1, 'Kurangi orang', Minus], [1, 'Tambah orang', Plus]] as const).map(([d, text, Icon]) => <button key={d} type="button" aria-label={text} disabled={v.people + d < 1 || v.people + d > 20} onClick={() => set({ people: v.people + d })} className="grid size-11 place-items-center rounded-full border border-line text-primary disabled:opacity-40"><Icon size={18} aria-hidden /></button>)}</div>
              </div>
            </div>
          </details>
          {wishes.length > 0 && <div><p className="mb-2 text-[13px] font-medium">Daftar Nanti dulu</p><div className="flex flex-wrap gap-2">{wishes.slice(0, 4).map((w) => <Chip key={w.id} on={w.name === v.name && w.amount === v.full} className="max-w-full" onClick={() => set({ name: w.name, full: w.amount, people: 1, category: w.category })}><span className="truncate">{w.name} {rupiah(w.amount)}</span></Chip>)}</div></div>}
        </Card>
        <section className="hidden rounded-card bg-soft p-5 xl:block">
          <CardTitle>Uji kondisi darurat</CardTitle>
          <p className="mt-1 mb-4">Batas harianmu sekarang {rupiah(stressDaily)}. Lihat jadinya berapa kalau kiriman telat atau ada biaya mendadak.</p>
          <Link href="/simulasi?mode=darurat" className={buttonClass('outline', 'w-full')}>Buka Stress Test</Link>
        </section>
      </div>
      {!r ? <p className="rounded-card border border-dashed border-line px-5 py-8 text-center text-muted">Isi harganya untuk membandingkan beli sekarang, tunda, atau batal.</p>
        : <Result r={r} pick={picked ?? r.best} onPick={setPicked} price={price} name={v.name.trim() || 'Rencana beli'} category={v.category} income={input.nextIncomeDate} today={input.today} wishes={wishes} cat={usage.find((u) => u.slug === v.category)!} />}
    </div>
  )
}

function Result({ r, pick, onPick, price, name, category, income, today, wishes, cat }: {
  r: Options; pick: Pick; onPick: (p: Pick) => void; price: number; name: string; category: Slug; income: Day; today: Day; wishes: Wish[]; cat: { spent: number; limit: number }
}) {
  const router = useRouter()
  const [busy, run] = useAction()
  const [tone, riskText] = RISK[r.now.risk], same = { free: r.free, limit: r.daily, runOut: null }
  const options: { id: Pick; title: string; sub: string; badge: string; tone: Tone; v: { free: number; limit: number; runOut: Day | null }; off?: boolean }[] = [
    { id: 'sekarang', title: 'Beli sekarang', sub: 'Dibayar hari ini', badge: riskText, tone, v: r.now },
    { id: 'tunda', title: `Tunda ke ${fmtDay(r.later)}`, sub: r.affordable ? 'Seminggu setelah uang masuk' : 'Lebih mahal dari uang masukmu', badge: r.best === 'tunda' ? 'Disarankan' : r.affordable ? 'Aman' : 'Belum cukup', tone: r.affordable ? 'ok' : 'warn', v: same, off: !r.affordable },
    { id: 'batal', title: 'Batal beli', sub: 'Simpan ke daftar Nanti dulu', badge: r.best === 'batal' ? 'Disarankan' : 'Paling aman', tone: 'ok', v: same },
  ]
  const remind = pick === 'tunda' ? r.later : null
  const saved = wishes.some((w) => w.name === name && w.amount === price && w.remindOn === remind)
  const pct = cat.limit ? Math.floor(((cat.spent + price) / cat.limit) * 100) : 0
  const wish = () => run(() => addWish({ name, amount: price, category, remindOn: remind }), () => toast.success(remind ? `Pengingat ${fmtDay(remind)} tersimpan` : 'Masuk daftar Nanti dulu', { description: remind ? 'Muncul di Beranda pada tanggal itu.' : undefined, action: { label: 'Lihat', onClick: () => router.push('/tabungan') } }))
  return (
    <div className="space-y-4 lg:space-y-5">
      <fieldset className="lg:rounded-card lg:border lg:border-line lg:bg-surface lg:p-5">
        <legend className="sr-only">Bandingkan 3 skenario</legend>
        <div className="mb-3 flex items-baseline justify-between"><CardTitle aria-hidden>Bandingkan 3 skenario</CardTitle><span className="text-[13px] text-muted">Ketuk untuk detail</span></div>
        <div className="grid gap-3 lg:grid-cols-3">
          {options.map((o) => (
            <label key={o.id} className={cx('block rounded-[18px] border-2 bg-surface p-4 xl:p-3.5 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-primary', o.off ? 'opacity-60' : 'cursor-pointer', pick === o.id ? 'border-primary' : 'border-line')}>
              <input type="radio" name="skenario" className="sr-only" checked={pick === o.id} disabled={o.off} onChange={() => onPick(o.id)} />
              <span className="flex flex-wrap items-center justify-between gap-2 lg:flex-col lg:items-start"><b className="text-[15px]">{o.title}</b><Badge tone={o.tone}>{o.badge}</Badge></span>
              <span className="block text-[12px] text-muted">{o.sub}</span>
              <span className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-3 lg:grid-cols-1">
                {([['Uang bebas', rupiah(o.v.free), o.v.free < 0], ['Batas/hari', rupiah(o.v.limit), o.v.limit < r.daily], [o.v.runOut ? 'Uang habis' : 'Cukup sampai', o.v.runOut ? `~${fmtDay(o.v.runOut)}` : fmtDay(income), !!o.v.runOut]] as const).map(([k, x, bad]) => (
                  <span key={k} className="block lg:flex lg:items-baseline lg:justify-between lg:gap-2"><span className="block text-[12px] whitespace-nowrap text-muted">{k}</span><b className={cx('whitespace-nowrap', bad && 'text-danger-ink')}>{x}</b></span>
                ))}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Card aria-live="polite">
        <CardTitle>{pick === 'sekarang' ? `Kalau ${name} dibeli sekarang` : pick === 'tunda' ? `Kalau ditunda ke ${fmtDay(r.later)}` : 'Kalau batal beli'}</CardTitle>
        <p className="mt-1.5">{pick === 'sekarang' ? nowText(r, income, today)
          : pick === 'tunda' ? `Periode ini tetap dengan batas ${rupiah(r.daily)}/hari. ${name} dibayar dari uang masuk ${fmtDay(income)}, jadi batas harian periode berikutnya turun sekitar ${rupiah(r.nextPeriodCut)}.`
          : `${rupiah(price)} tetap jadi uang bebas, dan batas harianmu tetap ${rupiah(r.daily)} sampai ${fmtDay(income)}.`}
          {pick === 'sekarang' && pct >= 80 && ` Anggaran ${categoryName(category)} jadi terpakai ${pct}%.`}</p>
        {r.chart.start > 0 && <SpendChart r={r} today={today} income={income} />}
        <div className="mt-5 grid gap-3 lg:flex">
          {pick === 'sekarang' ? <CatatButton prefill={{ amount: price, category, note: name === 'Rencana beli' ? '' : name }}>Catat sebagai pengeluaran</CatatButton>
            : <Button busy={busy} disabled={saved} onClick={wish}>{remind ? <Bell size={18} aria-hidden /> : <Bookmark size={18} aria-hidden />}{saved ? 'Sudah tersimpan' : remind ? `Ingatkan aku ${fmtDay(remind)}` : 'Simpan ke Nanti dulu'}</Button>}
          {pick === 'tunda' && <Button variant="outline" busy={busy} onClick={() => run(() => saveObligation({ name, category, amount: price, dueDate: r.later, recurrence: 'once', source: 'planned' }), () => { toast.success(`${name} masuk Agenda Biaya`); router.push('/rencana?tab=agenda#agenda') })}>Sisihkan di Agenda Biaya</Button>}
        </div>
        <p className="mt-4 text-[13px] text-muted">Asumsi: belanja harian mengikuti batas {rupiah(r.daily)}.{r.kurang && ` Dengan pola sekarang (±${rupiah(r.avg)}/hari), semua skenario habis lebih cepat.`}</p>
      </Card>
    </div>
  )
}

function nowText(r: Options, income: Day, today: Day) {
  if (r.now.free < 0) return `Uang bebasmu kurang ${rupiah(-r.now.free)}. Kebutuhan wajibmu bisa ikut terpakai.`
  if (!r.now.runOut) return r.now.limit === r.daily ? `Batas harianmu tetap ${rupiah(r.daily)} sampai ${fmtDay(income)}.` : `Batas harianmu turun sedikit jadi ${rupiah(r.now.limit)} sampai ${fmtDay(income)}.`
  const early = diffDays(r.now.runOut, income)
  return `Batas harianmu turun dari ${rupiah(r.daily)} jadi ${rupiah(r.now.limit)}. Kalau tetap belanja ${rupiah(r.daily)}/hari, uang bebas habis ${r.now.runOut === today ? 'hari ini' : `sekitar ${fmtDay(r.now.runOut)}`}, ${early} hari sebelum uang masuk.`
}

function SpendChart({ r, today, income }: { r: Options; today: Day; income: Day }) {
  const { start, left, end } = r.chart, keep = Math.max(0, start - r.daily * r.days), min = Math.min(0, end, left), y = (v: number) => ((start - v) / (start - min)) * 100
  const line = { fill: 'none', strokeWidth: 3, vectorEffect: 'non-scaling-stroke', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <div className="mt-5" role="img" aria-label={`Uang bebas dari hari ini sampai ${fmtDay(income)}. Tunda atau batal: ${rupiah(start)} turun ke ${rupiah(keep)}. Beli sekarang: ${rupiah(left)} turun ke ${rupiah(end)}.`}>
      <div className="relative h-40 lg:h-48">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible">
          <line x1="0" x2="100" y1={y(0)} y2={y(0)} stroke="#5f665d" strokeWidth="1" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
          <polyline points={`0,0 100,${y(keep)}`} stroke="var(--color-primary)" {...line} />
          <polyline points={`0,0 0,${y(left)} 100,${y(end)}`} stroke="var(--color-danger)" {...line} />
        </svg>
        <span className="absolute left-1 text-[12px] text-muted" style={{ top: `${y(0)}%` }}>Rp0</span>
      </div>
      <div className="mt-2 flex justify-between text-[12px] text-muted"><span>Hari ini, {fmtDay(today)}</span><span>Uang masuk {fmtDay(income)}</span></div>
      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]"><span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-primary" />Tunda atau batal</span><span className="flex items-center gap-2"><i className="h-0.5 w-5 bg-danger" />Beli sekarang</span></div>
    </div>
  )
}
