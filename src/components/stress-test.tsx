'use client'

import { Lock, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { lockBuffer } from '@/app/actions'
import { categoryName, type Slug } from '@/lib/categories'
import { fmtDay } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { RunwayInput } from '@/lib/runway/runway'
import { stressTest } from '@/lib/runway/simulate'
import { SegmentBar } from './runway-card'
import { AmountInput, Badge, Button, Card, CardTitle, Field, Sheet, Switch, inputClass } from './ui'
import { useAction } from './use-action'

const GROUP_WORK = 75_000
const RISK = { aman: ['ok', 'Masih aman'], 'hati-hati': ['warn', 'Lebih ketat'], berisiko: ['over', 'Berisiko'] } as const
type Scenario = { id: string; title: string; sub: string; cost: number; late: number; on: boolean; own?: boolean }

export function StressTest({ input, late, lateCost, foodCost, flexible, fixed, buffer, saved }: {
  input: RunwayInput; late: number; lateCost: number; foodCost: number; flexible: { slug: Slug; left: number }[]; fixed: string[]; buffer: number; saved: number
}) {
  const day = (n: number) => fmtDay(stressTest(input, { late: n, cost: 0 }).incomeDate)
  const [list, setList] = useState<Scenario[]>([
    { id: 'late', title: `Kiriman telat ${late} hari`, sub: `Uang masuk ${day(late)}, bukan ${day(0)}${lateCost ? `. Ada biaya wajib ${rupiah(lateCost)} di hari itu` : ''}`, cost: lateCost, late, on: true },
    { id: 'group', title: 'Biaya tugas kelompok mendadak', sub: rupiah(-GROUP_WORK), cost: GROUP_WORK, late: 0, on: false },
    { id: 'food', title: 'Makan naik 20% selama seminggu', sub: `+${rupiah(foodCost)}`, cost: foodCost, late: 0, on: false },
  ])
  const [draft, setDraft] = useState<{ name: string; amount: number } | null>(null)
  const [busy, run] = useAction()
  const on = list.filter((x) => x.on)
  const r = stressTest(input, { late: Math.max(0, ...on.map((x) => x.late)), cost: on.reduce((a, x) => a + x.cost, 0) })
  const [tone, label] = RISK[r.risk]
  return (
    <div className="grid items-start gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-[1fr_1.35fr]">
      <Card>
        <CardTitle className="mb-1">Skenario</CardTitle>
        {list.map((x) => (
          <div key={x.id} className="flex items-center gap-3 border-t border-line py-3.5 first-of-type:border-t-0">
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{x.title}</p><p className="text-[13px] text-muted">{x.sub}</p></div>
            {x.own && <button type="button" aria-label={`Hapus skenario ${x.title}`} onClick={() => setList(list.filter((y) => y.id !== x.id))} className="grid size-11 place-items-center text-muted"><X size={18} aria-hidden /></button>}
            <Switch label={x.title} checked={x.on} onChange={(v) => setList(list.map((y) => (y.id === x.id ? { ...y, on: v } : y)))} />
          </div>
        ))}
        <Button variant="outline" className="mt-3 w-full" onClick={() => setDraft({ name: '', amount: 0 })}><Plus size={18} aria-hidden />Buat skenario sendiri</Button>
      </Card>
      <div className="space-y-4 lg:space-y-5">
        <section aria-live="polite" aria-label="Hasil Stress Test" className="rounded-card bg-primary p-5 text-surface lg:p-7">
          <div className="flex items-center justify-between gap-3"><p className="text-[14px]">Batas harian baru</p><Badge tone={tone}>{label}</Badge></div>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2"><span className="text-[44px] leading-tight font-extrabold tracking-tighter lg:text-[56px]">{rupiah(r.limit)}</span><span className="text-[#dde6df]">/hari, dari {rupiah(r.daily)}</span></p>
          <div className="mt-4"><SegmentBar total={r.days} filled={r.lasts} /></div>
          <p className="mt-3">{r.daily === 0 || r.free <= 0 ? `Uang bebasmu tidak cukup sampai ${fmtDay(r.incomeDate)}. Kebutuhan wajib bisa ikut terpakai.` : r.short ? `Kalau tetap belanja ${rupiah(r.daily)}/hari, uang bebas cukup ${r.lasts} dari ${r.days} hari.` : `Dengan belanja ${rupiah(r.daily)}/hari, uang bebas tetap cukup sampai ${fmtDay(r.incomeDate)}.`}</p>
          <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-white/15 pt-4">
            {([['Uang bebas', rupiah(r.free)], ['Hari sampai uang masuk', `${r.days} hari`], ['Kurang kalau tetap', rupiah(r.short)]] as const).map(([k, v]) => <div key={k} className="flex flex-col justify-between"><dt className="text-[12px] text-[#dde6df]">{k}</dt><dd className="text-[15px] font-bold lg:text-[18px]">{v}</dd></div>)}
          </dl>
        </section>
        <div className="grid gap-4 *:min-w-0 lg:grid-cols-2 lg:gap-5">
          <Card>
            <CardTitle className="mb-1">Pos yang masih bisa dipangkas</CardTitle>
            {flexible.map((f) => <div key={f.slug} className="flex items-center justify-between gap-3 border-t border-line py-3 first-of-type:border-t-0"><div><p className="font-semibold">{categoryName(f.slug)}</p><p className="text-[13px] text-muted">Sisa batas {rupiah(f.left)}</p></div><Badge>Fleksibel</Badge></div>)}
            {!flexible.length && <p className="py-2 text-muted">Batas jajan dan kebutuhan pribadi sudah habis.</p>}
            {fixed.length > 0 && <p className="border-t border-line pt-3 text-[13px] text-muted"><b className="text-ink">Wajib, tidak dipangkas:</b> {fixed.join(', ')}</p>}
          </Card>
          <section className="flex flex-col rounded-card bg-soft p-5">
            <CardTitle>Emergency buffer minimum</CardTitle>
            <p className="mt-1 text-[28px] font-extrabold tracking-tight">{rupiah(buffer)}</p>
            <p className="mb-4">Cukup untuk sekitar 3 hari makan dan transport. Uangnya dipindah ke Dana darurat, jadi tidak ikut terpakai.</p>
            <Button className="mt-auto w-full" busy={busy} disabled={saved >= buffer} onClick={() => run(() => lockBuffer(buffer - saved), () => toast.success(`${rupiah(buffer - saved)} masuk Dana darurat`))}><Lock size={18} aria-hidden />{saved >= buffer ? `Sudah terkunci ${rupiah(saved)}` : `Kunci buffer ${rupiah(buffer - saved)}`}</Button>
          </section>
        </div>
      </div>
      {draft && (
        <Sheet title="Buat skenario sendiri" onClose={() => setDraft(null)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); setList([...list, { id: String(Date.now()), title: draft.name.trim(), sub: rupiah(-draft.amount), cost: draft.amount, late: 0, on: true, own: true }]); setDraft(null) }}>
            <Field label="Kejadiannya apa?"><input required maxLength={80} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Servis motor" className={inputClass} /></Field>
            <Field label="Biayanya"><AmountInput value={draft.amount} onChange={(amount) => setDraft({ ...draft, amount })} /></Field>
            <p className="text-[13px] text-muted">Hanya untuk simulasi ini, tidak disimpan.</p>
            <Button type="submit" className="w-full" disabled={!draft.name.trim() || !draft.amount}>Tambahkan</Button>
          </form>
        </Sheet>
      )}
    </div>
  )
}
