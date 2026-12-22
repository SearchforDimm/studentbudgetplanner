'use client'

import { ChevronRight, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { deleteEvent, deleteObligation, payObligation, saveEvent, saveObligation, skipObligation } from '@/app/actions'
import type { AcademicEvent } from '@/lib/data'
import { fmtDay, fmtRange, fmtShort, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { Obligation, Upcoming } from '@/lib/runway/runway'
import type { EventInput, ObligationInput } from '@/lib/schemas'
import { undoToast } from './catat'
import { CATEGORY_ICON, SOURCE_ICON, SOURCE_LABEL } from './icons'
import { EventSheet, ObligationSheet } from './obligation-sheet'
import { Button, Card, CardTitle, IconTile, Row, Sheet } from './ui'
import { useAction } from './use-action'
import { toast } from 'sonner'

const REPEAT = { once: 'Sekali', weekly: 'Tiap minggu', monthly: 'Tiap bulan' }
type Edit = { id: string | null; eventId: string | null; o: ObligationInput }

export function Agenda({ today, until, upcoming, obligations, events, reserved }: { today: Day; until: Day; upcoming: Upcoming[]; obligations: Obligation[]; events: AcademicEvent[]; reserved: number }) {
  const [edit, setEdit] = useState<Edit | null>(null)
  const [event, setEvent] = useState<EventInput | null>(null)
  const [pay, setPay] = useState<Upcoming | null>(null)
  const [busy, run] = useAction()
  const add = (o: Partial<ObligationInput> = {}, eventId: string | null = null) => setEdit({ id: null, eventId, o: { name: '', category: 'lainnya', amount: 0, dueDate: '', recurrence: 'once', source: 'routine', ...o } })
  return (
    <>
      <section className="flex items-center justify-between rounded-card bg-primary px-5 py-4 text-surface"><h2 className="text-[14px] font-medium tracking-normal">Disisihkan sampai {fmtDay(until)}</h2><p className="text-[20px] font-extrabold">{rupiah(reserved)}</p></section>
      <Button className="w-full" onClick={() => add()}><Plus size={18} aria-hidden />Tambah biaya</Button>
      <Card className="pb-2!">
        <CardTitle className="mb-1">Akan datang</CardTitle>
        {upcoming.map((o) => {
          const next = o.due === o.dueDate, late = o.due < today
          return <Row key={o.id + o.due} icon={CATEGORY_ICON[o.category]} tone={o.source === 'routine' ? 'ok' : 'warn'} title={o.name} sub={`${late ? 'Terlambat, ' : ''}${fmtShort(o.due)} · ${rupiah(o.amount)}`} subTone={late ? 'text-danger-ink' : undefined}
            right={next && <button type="button" onClick={() => setPay(o)} aria-label={`Bayar ${o.name}`} className="min-h-11 rounded-full bg-soft px-4 text-[13px] font-semibold text-primary hover:bg-mint">Bayar</button>} />
        })}
        {!upcoming.length && <p className="py-3 text-muted">Tidak ada biaya wajib sampai {fmtDay(until)}.</p>}
      </Card>
      <Card>
        <CardTitle className="mb-3">Kegiatan akademik & organisasi</CardTitle>
        {events.map((e) => (
          <div key={e.id} className="mb-3 rounded-btn bg-bg p-3">
            <div className="flex items-center gap-3"><IconTile icon={SOURCE_ICON[e.tag]} tone="warn" /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{e.name}</p><p className="text-[12px] text-muted">{fmtRange(e.startDate, e.endDate)} · {rupiah(obligations.filter((o) => (o as Obligation & { eventId?: string }).eventId === e.id).reduce((s, o) => s + o.amount, 0))} belum dibayar</p></div>
              <button type="button" disabled={busy} aria-label={`Hapus ${e.name} dan biayanya`} onClick={() => { if (confirm(`Hapus ${e.name} dan semua biayanya?`)) run(() => deleteEvent(e.id), () => toast('Kegiatan dihapus')) }} className="grid size-11 place-items-center rounded-full text-muted"><X size={18} aria-hidden /></button></div>
            <button type="button" onClick={() => add({ source: e.tag, category: e.tag === 'academic' ? 'fotokopi' : 'iuran', dueDate: e.startDate < today ? today : e.startDate }, e.id)} className="flex min-h-11 items-center gap-2 text-[13px] font-semibold text-primary"><Plus size={16} aria-hidden />Tambah estimasi biaya</button>
          </div>
        ))}
        {!events.length && <p className="mb-3 text-muted">Tambahkan UTS, praktikum, atau acara himpunan supaya biayanya disisihkan dari sekarang.</p>}
        <Button variant="outline" className="w-full" onClick={() => setEvent({ name: '', tag: 'academic', startDate: '', endDate: '' })}><Plus size={18} aria-hidden />Tambah kegiatan</Button>
      </Card>
      {obligations.length > 0 && (
        <Card className="pb-2!">
          <CardTitle className="mb-1">Semua biaya</CardTitle>
          {obligations.map((o) => (
            <button key={o.id} type="button" onClick={() => setEdit({ id: o.id, eventId: null, o: { name: o.name, category: o.category, amount: o.amount, dueDate: o.dueDate, recurrence: o.recurrence, source: o.source } })} className="block w-full border-t border-line text-left">
              <Row title={o.name} sub={`${REPEAT[o.recurrence]} · ${SOURCE_LABEL[o.source]} · ${fmtDay(o.dueDate)}`} right={<span className="flex items-center gap-1">{rupiah(o.amount)}<ChevronRight size={16} aria-hidden /></span>} />
            </button>
          ))}
        </Card>
      )}
      {edit && <ObligationSheet title={edit.id ? 'Ubah biaya' : 'Tambah biaya'} initial={edit.o} busy={busy} onClose={() => setEdit(null)}
        onSave={(o) => run(() => saveObligation(o, edit.id, edit.eventId), () => { setEdit(null); toast.success('Agenda biaya tersimpan') })}
        extra={edit.id && <Button variant="danger" className="w-full" disabled={busy} onClick={() => run(() => deleteObligation(edit.id), () => { setEdit(null); toast('Biaya dihapus') })}>Hapus biaya</Button>} />}
      {event && <EventSheet initial={event} min={today} busy={busy} onClose={() => setEvent(null)} onSave={(e) => run(() => saveEvent(e), () => { setEvent(null); toast.success('Kegiatan tersimpan') })} />}
      {pay && (
        <Sheet title={`Bayar ${pay.name}?`} onClose={() => setPay(null)}>
          <p className="mb-5 text-muted">{rupiah(pay.amount)} untuk {fmtShort(pay.due)} dicatat sebagai pengeluaran. Batas harianmu tidak berubah karena uangnya sudah disisihkan.</p>
          <div className="grid gap-3">
            <Button busy={busy} onClick={() => run(() => payObligation(pay.id, pay.due), (r) => { setPay(null); undoToast(r.id, `Dibayar · ${r.name} ${rupiah(r.amount)}`, 'Uang bebasmu tetap sama.') })}>Sudah dibayar</Button>
            <Button variant="outline" disabled={busy} onClick={() => run(() => skipObligation(pay.id, pay.due), () => { setPay(null); toast('Dilewati') })}>Lewati kali ini</Button>
          </div>
        </Sheet>
      )}
    </>
  )
}
