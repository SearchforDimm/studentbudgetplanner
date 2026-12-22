'use client'

import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { adjustBalance, updateProfile, updateSource } from '@/app/actions'
import type { Source } from '@/lib/data'
import { addDays, type Day } from '@/lib/date'
import { AmountInput, Button, Card, CardTitle, Chip, DateInput, Field, Switch, inputClass } from './ui'
import { useAction } from './use-action'

export function BalanceForm({ balance }: { balance: number }) {
  const [v, set] = useState(Math.max(0, balance))
  const [busy, run] = useAction()
  return (
    <Card className="space-y-4">
      <div><CardTitle>Samakan saldo</CardTitle><p className="text-[13px] text-muted">Kalau uang aslimu beda dengan catatan, isi jumlah yang benar.</p></div>
      <Field label="Saldo sekarang"><AmountInput value={v} onChange={set} /></Field>
      <Button className="w-full" variant="soft" busy={busy} disabled={v === balance} onClick={() => run(() => adjustBalance(v), () => toast.success('Saldo diperbarui'))}>Simpan saldo</Button>
    </Card>
  )
}

export function SourceForm({ source, name, today }: { source: Source; name: string; today: Day }) {
  const [v, set] = useState({ amount: source.amount, nextDate: source.nextDate, recurring: source.recurring })
  const [busy, run] = useAction()
  return (
    <Card className="space-y-4">
      <CardTitle>{name}</CardTitle>
      <Field label="Jumlah"><AmountInput value={v.amount} onChange={(amount) => set({ ...v, amount })} /></Field>
      <div><span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Masuk berikutnya</span><DateInput label={`Tanggal ${name} berikutnya`} icon={CalendarDays} value={v.nextDate} min={addDays(today, 1)} onChange={(nextDate) => set({ ...v, nextDate })} /></div>
      <div className="flex items-center justify-between"><span className="font-medium">Masuk rutin tiap bulan</span><Switch label={`${name} masuk rutin tiap bulan`} checked={v.recurring} onChange={(recurring) => set({ ...v, recurring })} /></div>
      <Button className="w-full" variant="soft" busy={busy} disabled={!v.amount} onClick={() => run(() => updateSource(source.id, v), () => toast.success(`${name} diperbarui`))}>Simpan</Button>
    </Card>
  )
}

const DAYS = [[1, 'Sen'], [2, 'Sel'], [3, 'Rab'], [4, 'Kam'], [5, 'Jum'], [6, 'Sab'], [0, 'Min']] as const
export function ProfileForm({ name, busyDays }: { name: string; busyDays: number[] }) {
  const [v, set] = useState({ name, busyDays })
  const [busy, run] = useAction()
  return (
    <Card className="space-y-4">
      <CardTitle>Tentang kamu</CardTitle>
      <Field label="Nama panggilan"><input value={v.name} maxLength={40} onChange={(e) => set({ ...v, name: e.target.value })} className={inputClass} /></Field>
      <fieldset><legend className="mb-2 text-[13px] font-medium">Hari kuliah penuh</legend>
        <div className="flex flex-wrap gap-2">{DAYS.map(([d, text]) => <Chip key={d} on={v.busyDays.includes(d)} onClick={() => set({ ...v, busyDays: v.busyDays.includes(d) ? v.busyDays.filter((x) => x !== d) : [...v.busyDays, d] })}>{text}</Chip>)}</div></fieldset>
      <Button className="w-full" variant="soft" busy={busy} onClick={() => run(() => updateProfile(v.name, v.busyDays), () => toast.success('Profil diperbarui'))}>Simpan</Button>
    </Card>
  )
}
