'use client'

import { ChevronRight, Plus, X } from 'lucide-react'
import { useState } from 'react'
import { deleteEvent, deleteObligation, payObligation, saveEvent, saveObligation, skipObligation } from '@/app/actions'
import type { AcademicEvent } from '@/lib/data'
import { addDays, fmtDay, fmtMid, fmtRange, fmtShort, weekday, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { expandObligations, type Obligation, type Upcoming } from '@/lib/runway/runway'
import type { EventInput, ObligationInput } from '@/lib/schemas'
import { AgendaCalendar } from './agenda-calendar'
import { undoToast } from './catat'
import { CATEGORY_ICON, SOURCE_ICON, SOURCE_LABEL } from './icons'
import { EventSheet, ObligationSheet } from './obligation-sheet'
import { Badge, Button, Card, CardTitle, Chip, IconTile, Row, Sheet } from './ui'
import { useAction } from './use-action'
import { toast } from 'sonner'

const KIND = { routine: 'Rutin', academic: 'Akademik', organization: 'Organisasi', planned: 'Rencana beli' } as const
const REPEAT = { once: 'Sekali', weekly: 'Tiap minggu', monthly: 'Tiap bulan' }
// Status tinggal di Akun menentukan biaya rutin mana yang ditawarkan.
const SUGGEST = {
  kos: [['Sewa kos', 'lainnya', 'monthly'], ['Laundry', 'laundry', 'monthly'], ['Listrik', 'lainnya', 'monthly']],
  ortu: [['Transport', 'transport', 'weekly'], ['Paket data', 'pribadi', 'monthly']],
} as const
type Edit = { id: string | null; eventId: string | null; o: ObligationInput }

/** Tombol tambah biaya yang bisa dipasang di mana saja. */
export function AddObligation({ className }: { className?: string }) {
  const [open, setOpen] = useState(false)
  const [busy, run] = useAction()
  return (
    <>
      <Button className={className} onClick={() => setOpen(true)}><Plus size={18} aria-hidden />Tambah agenda biaya</Button>
      {open && <ObligationSheet title="Tambah biaya" initial={{ name: '', category: 'lainnya', amount: 0, dueDate: '', recurrence: 'once', source: 'routine' }} busy={busy} onClose={() => setOpen(false)}
        onSave={(o) => run(() => saveObligation(o), () => { setOpen(false); toast.success('Agenda biaya tersimpan') })} />}
    </>
  )
}

export function Agenda({ today, until, upcoming, obligations, events, reserved, residence }: { residence: 'kos' | 'ortu' | null; today: Day; until: Day; upcoming: Upcoming[]; obligations: Obligation[]; events: AcademicEvent[]; reserved: number }) {
  const [edit, setEdit] = useState<Edit | null>(null)
  const [event, setEvent] = useState<EventInput | null>(null)
  const [pay, setPay] = useState<Upcoming | null>(null)
  const [busy, run] = useAction()
  const add = (o: Partial<ObligationInput> = {}, eventId: string | null = null) => setEdit({ id: null, eventId, o: { name: '', category: 'lainnya', amount: 0, dueDate: '', recurrence: 'once', source: 'routine', ...o } })
  const has = (name: string) => obligations.some((o) => o.name.toLowerCase().includes(name.toLowerCase().split(' ').at(-1)!))
  const suggestions = residence ? SUGGEST[residence].filter(([name]) => !has(name)) : []
  const sum = (k: keyof typeof KIND) => upcoming.reduce((a, o) => a + (o.source === k ? o.amount : 0), 0)
  // Biaya terdekat setelah uang masuk terlihat di kalender, tapi belum disisihkan.
  const after = expandObligations(obligations, addDays(until, 7)).find((o) => o.due >= until)
  return (
    <>
      <section className="rounded-card bg-primary p-5 text-surface lg:hidden">
        <div className="flex items-center justify-between gap-3"><h2 className="text-[13px] font-medium tracking-normal">Sudah disisihkan dari uang bebas</h2><Badge tone="warn">Radar</Badge></div>
        <p className="mt-1 text-[36px] leading-tight font-extrabold tracking-tighter">{rupiah(reserved)}</p>
        <p className="mt-1.5 text-[13px] text-[#dde6df]">{upcoming.length ? `${upcoming.length} agenda sampai uang masuk ${fmtMid(until)}. Uang ini tidak ikut dihitung sebagai uang bebas.` : `Tidak ada biaya wajib sampai uang masuk ${fmtMid(until)}.`}</p>
        <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-white/15 pt-3">{(['routine', 'academic', 'organization', 'planned'] as const).filter((k) => k !== 'planned' || sum(k)).map((k) => <div key={k}><dt className="text-[12px] text-[#dde6df]">{KIND[k]}</dt><dd className="text-[15px] font-bold">{rupiah(sum(k))}</dd></div>)}</dl>
      </section>
      <Card className="p-4! lg:hidden"><AgendaCalendar today={today} income={until} obligations={obligations} events={events} /></Card>
      <Card className="pb-2! lg:pb-5!">
        <div className="mb-4 hidden items-center gap-2.5 lg:flex"><CardTitle>Agenda Biaya</CardTitle>
          <Badge tone="warn">Radar + kalender akademik</Badge><b className="ml-auto text-primary">{rupiah(reserved)} sudah disisihkan dari uang bebas</b></div>
        <div className="xl:grid xl:grid-cols-[1.45fr_1fr] xl:gap-7">
          <div className="hidden lg:mb-5 lg:block xl:mb-0"><AgendaCalendar today={today} income={until} obligations={obligations} events={events} /></div>
          <div>
            {upcoming.map((o, i) => {
              const next = o.due === o.dueDate, late = o.due < today, group = weekName(o.due, today)
              return (
                <div key={o.id + o.due} className="border-t border-line first:border-t-0">
                  {(i === 0 || weekName(upcoming[i - 1].due, today) !== group) && <h3 className="pt-3 text-[13px] font-semibold tracking-normal text-muted first:pt-1">{group}</h3>}
                  <Row icon={CATEGORY_ICON[o.category]} tone={o.source === 'routine' ? 'ok' : 'warn'} title={o.name} sub={<>{late && 'Terlambat, '}{fmtShort(o.due)}<span className="lg:hidden"> · {kindName(o)}</span><span className="hidden lg:inline"> · {rupiah(o.amount)}</span></>} subTone={late ? 'text-danger-ink' : o.source === 'academic' ? 'text-amber-ink lg:text-muted' : undefined}
                    right={next ? <button type="button" onClick={() => setPay(o)} className="min-h-11 text-right lg:rounded-full lg:bg-soft lg:px-4 lg:hover:bg-mint"><span className="block leading-tight lg:hidden">{rupiah(o.amount)}</span><span className="text-[12px] font-semibold text-primary lg:text-[13px]">Bayar<span className="sr-only"> {o.name}</span></span></button> : <span className="lg:hidden">{rupiah(o.amount)}</span>} />
                </div>
              )
            })}
            {!upcoming.length && <p className="py-3 text-muted">Tidak ada biaya wajib sampai {fmtDay(until)}.</p>}
            {upcoming.length > 0 && <p className="mt-2 flex justify-between rounded-btn bg-hint px-4 py-3"><span className="text-muted">Total sampai {fmtDay(until)}</span><b>{rupiah(reserved)}</b></p>}
            {after && <p className="py-3 text-[12px] text-muted lg:hidden">{after.name} {fmtDay(after.due)} masuk periode berikutnya, jadi belum dihitung.</p>}
            {suggestions.length > 0 && <div className="py-3"><p className="mb-2 text-[13px] text-muted">Mungkin kamu juga punya:</p><div className="flex flex-wrap gap-2">{suggestions.map(([name, category, recurrence]) => <Chip key={name} icon={Plus} aria-pressed={undefined} onClick={() => add({ name, category, recurrence })}>{name}</Chip>)}</div></div>}
          </div>
        </div>
      </Card>
      <Button className="w-full lg:hidden" onClick={() => add()}><Plus size={18} aria-hidden />Tambah agenda biaya</Button>
      <div className="space-y-4 lg:grid lg:grid-cols-2 lg:items-start lg:gap-5 lg:space-y-0">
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
      </div>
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

const kindName = (o: Obligation) => o.source === 'routine' ? { once: 'Rutin', weekly: 'Rutin mingguan', monthly: 'Rutin bulanan' }[o.recurrence] : o.source === 'academic' ? 'Kalender akademik' : KIND[o.source]
const monday = (d: Day) => addDays(d, -((weekday(d) + 6) % 7))
function weekName(due: Day, today: Day) {
  if (due < today) return 'Terlambat'
  const m = monday(due), now = monday(today)
  return m === now ? 'Minggu ini' : m === addDays(now, 7) ? 'Minggu depan' : `Minggu ${fmtRange(m, addDays(m, 6))}`
}
