'use client'

import { CalendarClock, CalendarDays, CircleCheck, Minus, Plus, TriangleAlert, OctagonX } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { saveObligation } from '@/app/actions'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import { fmtDay, fmtShort } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { RunwayInput } from '@/lib/runway/runway'
import { simulatePurchase, type Simulation } from '@/lib/runway/simulate'
import { CatatButton } from './catat'
import { AmountInput, Button, Card, CardTitle, DateInput, Field, Progress, Select, inputClass } from './ui'
import { useAction } from './use-action'

export function Simulator({ input, usage, nextIncomeAmount, initialPrice, urgent }: { input: RunwayInput; usage: { slug: Slug; spent: number; limit: number }[]; nextIncomeAmount: number; initialPrice: number; urgent: boolean }) {
  const router = useRouter()
  const [name, setName] = useState('')
  const [full, setFull] = useState(initialPrice)
  const [people, setPeople] = useState(1)
  const [category, setCategory] = useState<Slug>(urgent ? 'lainnya' : 'pribadi')
  const [date, setDate] = useState(input.today)
  const [busy, run] = useAction()
  const price = Math.ceil(full / people)
  const cat = usage.find((u) => u.slug === category)!
  const r = price > 0 ? simulatePurchase({ ...input, price, date, nextIncomeAmount, category: cat }) : null
  const label = name.trim() || (urgent ? 'Biaya mendadak' : 'Rencana beli')
  const isToday = date === input.today
  return (
    <>
      <Card className="space-y-4">
        <Field label={urgent ? 'Biaya mendadaknya apa? (opsional)' : 'Mau beli apa? (opsional)'}><input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={urgent ? 'Servis motor' : 'Sepatu'} className={inputClass} /></Field>
        <Field label="Harga"><AmountInput value={full} onChange={setFull} className="text-[24px]! font-extrabold!" /></Field>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-[13px] font-medium">Patungan</p><p className="text-[12px] text-muted" aria-live="polite">{people === 1 ? 'Bayar sendiri' : `Dibagi ${people} orang, bagianmu ${rupiah(price)}`}</p></div>
          <div className="flex gap-2">{([[-1, 'Kurangi orang', Minus], [1, 'Tambah orang', Plus]] as const).map(([d, text, Icon]) => <button key={d} type="button" aria-label={text} disabled={people + d < 1 || people + d > 20} onClick={() => setPeople(people + d)} className="grid size-11 place-items-center rounded-full border border-line text-primary disabled:opacity-40"><Icon size={18} aria-hidden /></button>)}</div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Kategori"><Select value={category} onChange={(e) => setCategory(e.target.value as Slug)} className="pl-3! text-[14px]!">{CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}</Select></Field>
          <div><span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Kapan</span><DateInput label="Tanggal beli" icon={CalendarDays} value={date} min={input.today} onChange={setDate} text={isToday ? 'Hari ini' : fmtShort(date)} /></div>
        </div>
      </Card>
      {!r ? <p className="rounded-btn bg-hint px-4 py-3 text-muted">Isi harganya untuk melihat efeknya ke batas harian dan daya tahan uangmu.</p> : (
        <>
          <Verdict r={r} later={date >= input.nextIncomeDate} category={category} />
          <Compare r={r} category={category} />
          <div className="grid gap-3">
            {r.saferDate && r.verdict !== 'aman' && <Button variant="soft" onClick={() => setDate(r.saferDate!)}><CalendarClock size={18} aria-hidden />Coba beli {fmtDay(r.saferDate)}</Button>}
            {isToday && <CatatButton prefill={{ amount: price, category, note: name.trim() }}>Catat sebagai pengeluaran</CatatButton>}
            <Button variant={isToday ? 'outline' : 'primary'} busy={busy} onClick={() => run(() => saveObligation({ name: label, category, amount: price, dueDate: date, recurrence: 'once', source: 'planned' }), () => { toast.success(`${label} masuk Agenda Biaya`); router.push('/rencana?tab=agenda') })}>Simpan ke rencana</Button>
          </div>
        </>
      )}
    </>
  )
}

const STYLE = {
  aman: ['bg-soft', 'text-primary', CircleCheck, 'Aman dibeli'],
  'hati-hati': ['bg-amber-soft', 'text-amber-ink', TriangleAlert, 'Boleh, tapi hati-hati'],
  'belum-sekarang': ['bg-danger-soft', 'text-danger-ink', OctagonX, 'Belum sekarang'],
} as const

function Verdict({ r, later, category }: { r: Simulation; later: boolean; category: Slug }) {
  const [bg, text, Icon, title] = STYLE[r.verdict]
  const { before: b, after: a } = r
  const why = later ? (r.verdict === 'aman' ? 'Dibeli setelah uang masuk, jadi batas harianmu sekarang tidak berubah.' : 'Harganya lebih besar dari uang masukmu berikutnya. Kamu perlu menabung dulu.')
    : a.freeMoney < 0 ? `Uang bebasmu kurang ${rupiah(-a.freeMoney)}. Kebutuhan wajibmu bisa ikut terpakai.`
    : r.verdict === 'belum-sekarang' ? `Uangmu jadi habis sekitar ${fmtDay(a.runOutDate!)}, sebelum uang masuk ${fmtDay(a.nextIncomeDate)}.`
    : r.verdict === 'hati-hati' ? (a.safeDailyLimit < b.safeDailyLimit * 0.9 ? `Batas harianmu turun jadi ${rupiah(a.safeDailyLimit)} sampai ${fmtDay(a.nextIncomeDate)}.` : `Anggaran ${categoryName(category)} jadi terpakai ${r.categoryPctAfter}%.`)
    : 'Batas harianmu hampir tidak berubah.'
  return (
    <section aria-live="polite" className={`flex gap-3 rounded-card p-5 ${bg}`}>
      <Icon size={24} className={`shrink-0 ${text}`} aria-hidden />
      <div><h2 className={`text-[18px] font-extrabold ${text}`}>{title}</h2><p className="mt-0.5">{why}{r.saferDate && ` Paling aman tunggu ${fmtDay(r.saferDate)}.`}</p></div>
    </section>
  )
}

function Compare({ r, category }: { r: Simulation; category: Slug }) {
  const { before: b, after: a } = r
  const rows = [
    ['Batas aman/hari', rupiah(b.safeDailyLimit), rupiah(a.safeDailyLimit)],
    ['Sisa hari ini', rupiah(b.remainingToday), rupiah(a.remainingToday)],
    ['Uang bebas', rupiah(b.freeMoney), rupiah(a.freeMoney)],
    ['Daya tahan', `${b.runwayDays} dari ${b.daysToIncome} hari`, `${a.runwayDays} dari ${a.daysToIncome} hari`],
    ['Status', b.status === 'aman' ? 'Aman' : 'Kurang', a.status === 'aman' ? 'Aman' : 'Kurang'],
  ]
  return (
    <Card>
      <CardTitle className="mb-2">Sebelum dan sesudah</CardTitle>
      <table className="w-full text-[13px]">
        <thead><tr className="text-left text-muted"><th className="py-2 font-medium"><span className="sr-only">Ukuran</span></th><th className="py-2 text-right font-medium">Sekarang</th><th className="py-2 text-right font-medium">Kalau beli</th></tr></thead>
        <tbody>{rows.map(([k, x, y]) => <tr key={k} className="border-t border-line"><th scope="row" className="py-3 text-left font-medium">{k}</th><td className="py-3 text-right">{x}</td><td className="py-3 pl-2 text-right font-bold">{y}</td></tr>)}</tbody>
      </table>
      <div className="border-t border-line pt-3"><div className="mb-2 flex justify-between text-[13px]"><span className="font-medium">{categoryName(category)}</span><span>{r.categoryPctBefore}% → <b>{r.categoryPctAfter}%</b></span></div>
        <Progress value={r.categoryPctAfter} tone={r.categoryPctAfter >= 100 ? 'over' : r.categoryPctAfter >= 80 ? 'warn' : 'ok'} label={`Pemakaian ${categoryName(category)} kalau beli`} /></div>
    </Card>
  )
}
