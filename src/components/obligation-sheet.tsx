'use client'

import { CalendarDays } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { CATEGORIES, type Slug } from '@/lib/categories'
import type { Day } from '@/lib/date'
import type { EventInput, ObligationInput } from '@/lib/schemas'
import { AmountInput, Button, DateInput, Field, Segmented, Select, Sheet, inputClass } from './ui'

/** Form satu biaya: dipakai di onboarding dan Agenda Biaya. */
export function ObligationSheet({ initial, title, min, busy, onSave, onClose, extra }: {
  initial: ObligationInput; title: string; min?: Day; busy?: boolean; onSave: (o: ObligationInput) => void; onClose: () => void; extra?: ReactNode
}) {
  const [o, setO] = useState(initial)
  const set = (p: Partial<ObligationInput>) => setO({ ...o, ...p })
  return (
    <Sheet title={title} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave({ ...o, name: o.name.trim() }) }}>
        <Field label="Nama biaya"><input required maxLength={80} value={o.name} onChange={(e) => set({ name: e.target.value })} className={inputClass} /></Field>
        <Field label="Jumlah"><AmountInput value={o.amount} onChange={(amount) => set({ amount })} /></Field>
        <Segmented label="Pengulangan" value={o.recurrence} onChange={(recurrence) => set({ recurrence })} options={[['once', 'Sekali'], ['weekly', 'Mingguan'], ['monthly', 'Bulanan']]} />
        <div>
          <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>{o.recurrence === 'once' ? 'Tanggal bayar' : 'Tanggal bayar berikutnya'}</span>
          <DateInput label="Tanggal bayar" icon={CalendarDays} value={o.dueDate} min={min} onChange={(dueDate) => set({ dueDate })} />
        </div>
        <Field label="Kategori">
          <Select value={o.category} onChange={(e) => set({ category: e.target.value as Slug })}>
            {CATEGORIES.map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
          </Select>
        </Field>
        <Button type="submit" className="w-full" busy={busy} disabled={!o.amount || !o.name.trim() || !o.dueDate}>Simpan</Button>
        {extra}
      </form>
    </Sheet>
  )
}

export function EventSheet({ initial, min, busy, onSave, onClose }: { initial: EventInput; min: Day; busy?: boolean; onSave: (e: EventInput) => void; onClose: () => void }) {
  const [v, setV] = useState(initial)
  return (
    <Sheet title="Tambah kegiatan" onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onSave({ ...v, name: v.name.trim() }) }}>
        <Field label="Nama kegiatan"><input required maxLength={80} value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className={inputClass} /></Field>
        <div>
          <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Mulai</span>
          <DateInput label="Tanggal mulai" icon={CalendarDays} value={v.startDate} min={min} onChange={(d) => setV({ ...v, startDate: d, endDate: v.endDate < d ? d : v.endDate })} />
        </div>
        <div>
          <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Selesai</span>
          <DateInput label="Tanggal selesai" icon={CalendarDays} value={v.endDate} min={v.startDate || min} onChange={(d) => setV({ ...v, endDate: d })} />
        </div>
        <Button type="submit" className="w-full" busy={busy} disabled={!v.name.trim() || !v.startDate || !v.endDate}>Simpan kegiatan</Button>
      </form>
    </Sheet>
  )
}
