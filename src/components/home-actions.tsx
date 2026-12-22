'use client'

import { CalendarDays } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { receiveIncome, setDailyLimit, updateSource } from '@/app/actions'
import type { Source } from '@/lib/data'
import { addDays, addMonths, fmtDay, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { AmountInput, Button, Card, CardTitle, DateInput, Field } from './ui'
import { useAction } from './use-action'

export function ApplyLimit({ limit, on }: { limit: number; on: boolean }) {
  const [busy, run] = useAction()
  return <Button className="w-full" variant={on ? 'outline' : 'primary'} busy={busy} onClick={() => run(() => setDailyLimit(!on), () => toast.success(on ? 'Batas kembali otomatis' : `Batas ${rupiah(limit)}/hari diterapkan`))}>{on ? 'Kembali ke batas otomatis' : `Terapkan batas ${rupiah(limit)}`}</Button>
}

/** Muncul saat tanggal uang masuk tiba; konfirmasi membuka periode anggaran baru. */
export function IncomeDue({ source, name, today }: { source: Source; name: string; today: Day }) {
  let next = addMonths(source.nextDate, 1, source.recurrenceDay)
  while (next <= today) next = addMonths(next, 1, source.recurrenceDay)
  const [amount, setAmount] = useState(source.amount)
  const [date, setDate] = useState(next)
  const [busy, run] = useAction()
  return (
    <Card className="space-y-4 border-primary!">
      <div><CardTitle>{name} sudah masuk?</CardTitle><p className="text-muted">Dijadwalkan {fmtDay(source.nextDate)}. Konfirmasi supaya hitungan daya tahan uangmu mulai dari awal lagi.</p></div>
      <Field label="Jumlah yang masuk"><AmountInput value={amount} onChange={setAmount} /></Field>
      <div>
        <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Uang masuk berikutnya</span>
        <DateInput label="Uang masuk berikutnya" icon={CalendarDays} value={date} min={addDays(today, 1)} onChange={setDate} />
      </div>
      <Button className="w-full" busy={busy} disabled={!amount} onClick={() => run(() => receiveIncome(source.id, amount, date), () => toast.success('Uang masuk tercatat'))}>Sudah masuk</Button>
      <Button className="w-full" variant="ghost" disabled={busy} onClick={() => run(() => updateSource(source.id, { amount: source.amount, nextDate: addDays(today, 1), recurring: source.recurring }), () => toast('Oke, kami tanyakan lagi besok'))}>Belum, tanya lagi besok</Button>
    </Card>
  )
}
