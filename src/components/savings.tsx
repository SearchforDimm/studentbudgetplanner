'use client'

import { CalendarDays, Lock, Pencil, Plus, Shield, Target } from 'lucide-react'
import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { addWish, deleteGoal, deleteWish, lockBuffer, moveSavings, saveGoal } from '@/app/actions'
import type { Wish } from '@/lib/data'
import { fmtDay, fmtFull, fmtMonth, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { Goal, GoalPlan, SavingsPlan } from '@/lib/runway/savings'
import { AmountInput, Button, Card, CardTitle, DateInput, Field, IconTile, Progress, Sheet, inputClass } from './ui'
import { useAction } from './use-action'

export function AddGoal({ today, variant, className, label = 'Tambah target' }: { today: Day; variant?: 'primary' | 'outline'; className?: string; label?: ReactNode }) {
  const [open, setOpen] = useState(false)
  return <><Button variant={variant} className={className} onClick={() => setOpen(true)}><Plus size={18} aria-hidden />{label}</Button>{open && <GoalSheet today={today} onClose={() => setOpen(false)} />}</>
}

function GoalSheet({ goal, today, onClose }: { goal?: Goal; today: Day; onClose: () => void }) {
  const [v, setV] = useState({ name: goal?.name ?? '', target: goal?.target ?? 0, targetDate: goal?.targetDate ?? null, already: 0 })
  const [sure, setSure] = useState(false)
  const [busy, run] = useAction()
  const goalOnly = goal?.kind !== 'emergency'
  return (
    <Sheet title={goal ? `Ubah ${goal.name}` : 'Tambah target'} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => saveGoal({ ...v, name: v.name.trim() }, goal?.id ?? null), () => { onClose(); toast.success('Target tersimpan') }) }}>
        {goalOnly && <Field label="Nama target"><input required maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} placeholder="Tiket pulang kampung" className={inputClass} /></Field>}
        <Field label="Target"><AmountInput value={v.target} onChange={(target) => setV({ ...v, target })} /></Field>
        {!goal && <div><Field label="Sudah terkumpul (opsional)"><AmountInput value={v.already} onChange={(already) => setV({ ...v, already })} /></Field><p className="mt-1 text-[12px] text-muted">Uang yang sudah kamu simpan di tempat lain. Saldo harianmu tidak berkurang.</p></div>}
        {goalOnly && <div><span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Dibutuhkan tanggal (opsional)</span><DateInput label="Dibutuhkan tanggal" icon={CalendarDays} value={v.targetDate ?? ''} min={today} onChange={(targetDate) => setV({ ...v, targetDate })} />
          {v.targetDate && <button type="button" className="min-h-11 text-[13px] font-semibold text-primary" onClick={() => setV({ ...v, targetDate: null })}>Hapus tanggal</button>}</div>}
        <Button type="submit" className="w-full" busy={busy} disabled={!v.target || !v.name.trim()}>Simpan</Button>
        {goal && goalOnly && <Button variant="danger" className="w-full" busy={busy} onClick={() => (sure ? run(() => deleteGoal(goal.id), () => { onClose(); toast.success(`${goal.name} dihapus`) }) : setSure(true))}>{sure ? (goal.saved ? `Yakin? ${rupiah(goal.saved)} kembali ke saldo` : 'Yakin, hapus target ini') : 'Hapus target'}</Button>}
      </form>
    </Sheet>
  )
}

function MoveSheet({ goal, back, free, onClose }: { goal: Goal; back: boolean; free: number; onClose: () => void }) {
  const max = Math.max(0, back ? goal.saved : free)
  const [amount, setAmount] = useState(0)
  const [busy, run] = useAction()
  return (
    <Sheet title={back ? `Ambil dari ${goal.name}` : `Tambah ke ${goal.name}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => moveSavings(goal.id, amount, back), () => { onClose(); toast.success(back ? `${rupiah(amount)} kembali ke saldo` : `${rupiah(amount)} masuk ${goal.name}`) }) }}>
        <Field label="Jumlah" error={amount > max ? `Paling banyak ${rupiah(max)}` : undefined}><AmountInput autoFocus value={amount} onChange={setAmount} className="text-[24px]! font-extrabold!" /></Field>
        <p className="rounded-btn bg-hint px-4 py-3">{back ? `Tersimpan ${rupiah(goal.saved)}. Uangnya kembali ke saldo, lalu catat pengeluarannya seperti biasa.` : `Diambil dari uang bebasmu, sekarang ${rupiah(free)}. Batas harianmu ikut dihitung ulang.`}</p>
        <Button type="submit" className="w-full" busy={busy} disabled={!amount || amount > max}>{back ? 'Ambil' : 'Simpan'}</Button>
      </form>
    </Sheet>
  )
}

type Open = { goal: Goal; mode: 'in' | 'out' | 'edit' }
const Sheets = ({ open, free, today, onClose }: { open: Open | null; free: number; today: Day; onClose: () => void }) =>
  !open ? null : open.mode === 'edit' ? <GoalSheet goal={open.goal} today={today} onClose={onClose} /> : <MoveSheet goal={open.goal} back={open.mode === 'out'} free={free} onClose={onClose} />

export function EmergencyCard({ plan, buffer, free, today, income }: { plan: SavingsPlan; buffer: number; free: number; today: Day; income: Day }) {
  const [open, setOpen] = useState<Open | null>(null)
  const [busy, run] = useAction()
  const g = plan.emergency
  return (
    <section aria-label="Dana darurat" className="rounded-card bg-primary p-5 text-surface lg:p-6">
      <div className="flex items-center justify-between"><h2 className="flex items-center gap-2 text-[16px] font-bold lg:text-[18px]"><Shield size={18} className="lg:hidden" aria-hidden />Dana darurat</h2>{g && <span className="inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-[12px] font-bold text-primary lg:bg-white/15 lg:text-surface"><Lock size={13} className="hidden lg:block" aria-hidden />Terkunci</span>}</div>
      {!g ? (
        <><p className="mt-2 mb-4">Belum ada. Mulai dengan {rupiah(buffer)}, cukup untuk sekitar 3 hari makan dan transport. Targetnya {rupiah(buffer * 3)}, bisa diubah nanti.</p>
          <Button variant="outline" className="w-full" busy={busy} onClick={() => run(() => lockBuffer(buffer), () => toast.success('Dana darurat dibuat'))}>Mulai dengan {rupiah(buffer)}</Button></>
      ) : (
        <>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-[36px] leading-tight font-extrabold tracking-tighter lg:text-[44px]">{rupiah(g.saved)}</span><span className="text-[#dde6df]">dari target {rupiah(g.target)}</span></p>
          <div className="mt-3 mb-2"><Progress value={g.pct} label="Dana darurat terkumpul" fill="bg-mint" track="bg-white/20" /></div>
          <p className="flex flex-wrap justify-between gap-x-4 text-[13px] text-[#dde6df]"><b className="text-surface">{g.pct}% terkumpul</b>{plan.emergencyDone && <span>Lengkap {fmtMonth(plan.emergencyDone)}<span className="hidden lg:inline"> kalau menabung {rupiah(plan.emergencyPer)} tiap uang masuk</span></span>}</p>
          <p className="mt-4 text-[#dde6df]">Tidak dihitung sebagai uang bebas. Pakai hanya untuk kejadian mendadak, misalnya uang yang masuk {fmtDay(income)} terlambat.</p>
          <div className="mt-5 grid grid-cols-2 gap-3"><Button variant="outline" onClick={() => setOpen({ goal: g, mode: 'in' })}>Tambah dana</Button><Button className="border border-white/40 max-lg:px-1! max-lg:text-[14px]!" disabled={!g.saved} onClick={() => setOpen({ goal: g, mode: 'out' })}>Pakai saat darurat</Button></div>
          <button type="button" className="mt-2 min-h-11 text-[13px] font-semibold underline underline-offset-4" onClick={() => setOpen({ goal: g, mode: 'edit' })}>Ubah target</button>
        </>
      )}
      <Sheets open={open} free={free} today={today} onClose={() => setOpen(null)} />
    </section>
  )
}

const statusText = (g: GoalPlan) => g.status === 'done' ? 'Tercapai' : `${g.pct}%${g.status === 'ontrack' ? ' · sesuai jadwal' : g.status === 'behind' ? ` · di belakang jadwal, ${g.incomes} uang masuk lagi` : ''}`
export function GoalList({ plan, free, today }: { plan: SavingsPlan; free: number; today: Day }) {
  const [open, setOpen] = useState<Open | null>(null)
  return (
    <Card>
      <div className="mb-1 flex items-baseline justify-between"><CardTitle>Target tabungan</CardTitle>{plan.goals.length > 0 && <span className="text-[13px] text-muted">Total {rupiah(plan.total)}</span>}</div>
      {!plan.goals.length && <p className="py-3 text-muted">Belum ada target. Tambahkan sesuatu yang mau kamu kumpulkan, misalnya tiket pulang.</p>}
      {plan.goals.map((g) => (
        <div key={g.id} className="border-t border-line py-4 first-of-type:border-t-0">
          <div className="flex items-center gap-3">
            <span className="hidden lg:block"><IconTile icon={Target} /></span>
            <div className="min-w-0 flex-1"><p className="flex justify-between gap-3 font-semibold"><span className="truncate">{g.name}</span><b className="lg:hidden">{rupiah(g.saved)}</b></p><p className="text-[12px] text-muted">{g.targetDate ? `Untuk ${fmtDay(g.targetDate)} ${g.targetDate.slice(0, 4)}` : 'Tanpa tanggal'}{g.per > 0 && ` · ${rupiah(g.per)} per uang masuk`}</p></div>
            <button type="button" aria-label={`Ubah ${g.name}`} className="hidden size-11 place-items-center rounded-full text-primary hover:bg-hint lg:grid" onClick={() => setOpen({ goal: g, mode: 'edit' })}><Pencil size={16} aria-hidden /></button>
          </div>
          <div className="mt-3 mb-2"><Progress value={g.pct} tone={g.status === 'behind' ? 'warn' : 'ok'} label={`${g.name} terkumpul`} /></div>
          <div className="flex flex-wrap items-center justify-between gap-x-3"><span className="hidden text-[13px] lg:inline"><b>{rupiah(g.saved)}</b> <span className="text-muted">dari {rupiah(g.target)} · {statusText(g)}</span></span>
            <span className="flex w-full justify-between gap-3 text-[12px] lg:hidden"><b className={`font-semibold ${g.status === 'behind' ? 'text-amber-ink' : 'text-primary'}`}>{statusText(g)}</b><span className="shrink-0 text-muted">dari {rupiah(g.target)}</span></span>
            <span className="flex max-lg:-mb-2 max-lg:-ml-3"><button type="button" aria-label={`Ubah target ${g.name}`} className="min-h-11 px-3 text-[13px] font-semibold text-muted lg:hidden" onClick={() => setOpen({ goal: g, mode: 'edit' })}>Ubah</button>{g.saved > 0 && <button type="button" aria-label={`Ambil dari ${g.name}`} className="min-h-11 px-3 text-[13px] font-semibold text-muted" onClick={() => setOpen({ goal: g, mode: 'out' })}>Ambil</button>}{g.status !== 'done' && <button type="button" aria-label={`Tambah dana ke ${g.name}`} className="min-h-11 px-3 text-[13px] font-semibold text-primary" onClick={() => setOpen({ goal: g, mode: 'in' })}>Tambah dana</button>}</span></div>
        </div>
      ))}
      <AddGoal today={today} variant="outline" className="mt-2 w-full max-lg:border-dashed max-lg:border-[#b9c2b8]" label={<span>Tambah target<span className="lg:hidden"> baru</span></span>} />
      <Sheets open={open} free={free} today={today} onClose={() => setOpen(null)} />
    </Card>
  )
}

export function DropWish({ wish }: { wish: Wish }) {
  const [busy, run] = useAction()
  const { id, ...rest } = wish
  return <Button variant="ghost" className="min-h-11! px-3! text-[13px]!" busy={busy} aria-label={`Hapus ${wish.name} dari Nanti dulu`} onClick={() => run(() => deleteWish(id), () => toast.success(`${wish.name} dihapus`, { action: { label: 'Batalkan', onClick: () => run(() => addWish(rest)) } }))}>Hapus</Button>
}

export const WishList = ({ wishes }: { wishes: Wish[] }) => (
  <Card>
    <CardTitle>Daftar “Nanti dulu”</CardTitle><p className="mb-1 text-[13px] text-muted">Barang yang kamu tunda. Cek lagi sebelum benar-benar beli.</p>
    {!wishes.length && <p className="py-3 text-muted">Masih kosong. Simpan dari halaman Simulasi.</p>}
    {wishes.map((w) => (
      <div key={w.id} className="flex flex-wrap items-center gap-x-3 border-t border-line py-3 first-of-type:border-t-0">
        <div className="min-w-0 flex-1 lg:min-w-32"><p className="truncate font-semibold">{w.name}</p><p className="text-[12px] text-muted"><span className="hidden lg:inline">{rupiah(w.amount)} · </span>{w.remindOn ? <span className="max-lg:font-semibold max-lg:text-amber-ink" title={fmtFull(w.remindOn)}>Diingatkan {fmtDay(w.remindOn)}</span> : 'Belum ada tanggal'}</p></div>
        <b className="shrink-0 lg:hidden">{rupiah(w.amount)}</b>
        <div className="flex items-center max-lg:-mb-2 max-lg:-ml-2 max-lg:w-full"><Link href={`/simulasi?harga=${w.amount}&nama=${encodeURIComponent(w.name)}`} aria-label={`Simulasikan lagi ${w.name}`} className="inline-flex min-h-11 items-center px-2 text-[13px] font-semibold text-primary">Simulasikan lagi</Link><DropWish wish={w} /></div>
      </div>
    ))}
  </Card>
)
