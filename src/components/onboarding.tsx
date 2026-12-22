'use client'

import { Building2, CalendarDays, Check, ChevronLeft, GraduationCap, Info, Plus, Repeat, Smartphone, Users, Wallet, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { finishSetup, saveSetup, trackStart } from '@/app/actions'
import type { Slug } from '@/lib/categories'
import { addDays, dayOfMonth, diffDays, fmtDay, fmtFull, fmtRange, fmtShort, weekday, type Day, type Recurrence } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { expandObligations } from '@/lib/runway/runway'
import type { EventInput, ObligationInput, SetupInput } from '@/lib/schemas'
import { STEPS, type Step } from '@/lib/steps'
import { CATEGORY_ICON } from './icons'
import { EventSheet, ObligationSheet } from './obligation-sheet'
import { AmountInput, Badge, Button, Card, Chip, DateInput, IconTile, Row, Switch } from './ui'
import { useAction } from './use-action'

// Jawaban disimpan di sessionStorage per pengguna supaya refresh tidak menghapusnya.
type Draft = SetupInput
const EMPTY: Draft = { balances: { total: 0, cash: 0, bank: 0, ewallet: 0 }, sources: [], obligations: [], events: [] }
const storageKey = (userId: string) => `onboarding:${userId}`
const listeners = new Set<() => void>()
let cached: { raw: string | null; draft: Draft } = { raw: null, draft: EMPTY }

function read(userId: string): Draft {
  const raw = sessionStorage.getItem(storageKey(userId))
  if (raw !== cached.raw) {
    let draft = EMPTY
    try { if (raw) draft = JSON.parse(raw) } catch {}
    cached = { raw, draft }
  }
  return cached.draft
}
function useDraft(userId: string) {
  const draft = useSyncExternalStore<Draft | null>((l) => { listeners.add(l); return () => listeners.delete(l) }, () => read(userId), () => null)
  const set = (p: Partial<Draft>) => { sessionStorage.setItem(storageKey(userId), JSON.stringify({ ...read(userId), ...p })); listeners.forEach((l) => l()) }
  return [draft, set] as const
}

const nextDate = (d: Draft): Day | null => d.sources.map((s) => s.nextDate).filter(Boolean).sort()[0] ?? null
const sourcesReady = (d: Draft, today: Day) => d.sources.length > 0 && d.sources.every((s) => s.amount > 0 && s.nextDate > today)
const allCosts = (d: Draft) => [...d.obligations, ...d.events.flatMap((e) => e.costs)]
const occurrences = (list: ObligationInput[], until: Day) => expandObligations(list.map((o, i) => ({ ...o, id: String(i), done: false, recurrenceDay: dayOfMonth(o.dueDate) })), until)
const total = (list: ObligationInput[], until: Day) => occurrences(list, until).reduce((s, o) => s + o.amount, 0)

export function Onboarding({ step, userId, today }: { step: Step; userId: string; today: Day }) {
  const [draft, set] = useDraft(userId)
  const router = useRouter()
  const [busy, run] = useAction()
  const at = STEPS.indexOf(step)
  const missing = draft && at >= 2 && !sourcesReady(draft, today)
  useEffect(() => { if (missing) router.replace('/onboarding/uang-masuk') }, [missing, router])
  useEffect(() => { if (step === 'saldo' && !sessionStorage.getItem(storageKey(userId))) void trackStart().catch(() => {}) }, [step, userId])
  if (!draft || missing) return <main className="min-h-dvh" aria-busy />

  const go = (to: string) => router.push(`/onboarding/${to}`)
  const submit = (d: Draft) => run(() => saveSetup(d), () => go('hasil'))
  const until = nextDate(draft)
  const props = { draft, set, today, until: until ?? today }
  return (
    <main className="flex min-h-dvh flex-col px-4 pt-5 pb-6">
      <div className="mb-6 flex items-center gap-4">
        <button type="button" aria-label="Kembali" disabled={at === 0} onClick={() => go(STEPS[at - 1])} className="grid size-11 place-items-center rounded-full border border-line bg-surface text-primary disabled:opacity-40"><ChevronLeft size={20} aria-hidden /></button>
        <div className="flex flex-1 gap-1.5" aria-hidden>{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-primary' : 'bg-track'}`} />)}</div>
        <p className="text-[12px] font-medium">Langkah {at + 1} dari 4</p>
      </div>
      <div className="flex-1 space-y-4">
        {step === 'saldo' && <Balance {...props} />}
        {step === 'uang-masuk' && <Income {...props} />}
        {step === 'kebutuhan' && <Needs {...props} />}
        {step === 'akademik' && <Academic {...props} />}
      </div>
      <div className="mt-6 grid gap-1 border-t border-line pt-4">
        <Button busy={busy} disabled={step === 'uang-masuk' && !sourcesReady(draft, today)} onClick={() => (at === 3 ? submit(draft) : go(STEPS[at + 1]))}>Lanjut</Button>
        {at === 3 && draft.events.length > 0 && <Button variant="ghost" disabled={busy} onClick={() => { set({ events: [] }); submit({ ...draft, events: [] }) }}>Lewati dulu</Button>}
      </div>
    </main>
  )
}

type StepProps = { draft: Draft; set: (p: Partial<Draft>) => void; today: Day; until: Day }
const Heading = ({ title, children }: { title: string; children: ReactNode }) => <div><h1 className="text-[24px] leading-tight font-extrabold">{title}</h1><p className="mt-1.5 text-muted">{children}</p></div>

function Balance({ draft, set }: StepProps) {
  const b = draft.balances
  const setPart = (p: Partial<Draft['balances']>) => { const n = { ...b, ...p }; set({ balances: { ...n, total: n.cash + n.bank + n.ewallet } }) }
  return (
    <>
      <Heading title="Berapa uangmu sekarang?">Gabungan uang tunai, rekening, dan e-wallet. Ini titik awal hitungan daya tahan uangmu.</Heading>
      <label className="block rounded-card border-2 border-primary bg-white px-5 py-4">
        <span className="text-[13px] font-medium">Saldo total</span>
        <AmountInput value={b.total} onChange={(v) => set({ balances: { total: v, cash: 0, bank: 0, ewallet: 0 } })} className="min-h-0! border-0! px-0! text-[40px]! leading-tight font-extrabold! tracking-tight outline-none!" />
      </label>
      <Card>
        <div className="mb-2 flex items-center justify-between"><h2 className="font-bold">Rinci per sumber</h2><Badge>Opsional</Badge></div>
        {([['cash', 'Tunai', Wallet], ['bank', 'Rekening bank', Building2], ['ewallet', 'E-wallet', Smartphone]] as const).map(([k, label, icon]) => (
          <label key={k} className="flex items-center gap-3 border-t border-line py-2">
            <IconTile icon={icon} /><span className="flex-1 font-medium">{label}</span>
            <AmountInput value={b[k]} onChange={(v) => setPart({ [k]: v })} className="w-36! min-h-11! border-transparent! bg-transparent! px-2! text-right font-bold!" />
          </label>
        ))}
      </Card>
      <p className="flex gap-2.5 rounded-btn bg-hint px-4 py-3 text-[13px] text-muted"><Info size={18} className="shrink-0 text-primary" aria-hidden />Saldo bisa diperbarui kapan saja lewat Profil kalau ada uang masuk atau keluar yang lupa dicatat.</p>
    </>
  )
}

const KINDS = [['parents', 'Kiriman orang tua'], ['scholarship', 'Beasiswa'], ['parttime', 'Kerja part-time']] as const
function Income({ draft, set, today }: StepProps) {
  const s = draft.sources
  const update = (kind: string, p: Partial<Draft['sources'][number]>) => set({ sources: s.map((x) => (x.kind === kind ? { ...x, ...p } : x)) })
  const until = nextDate(draft)
  return (
    <>
      <Heading title="Kapan uang berikutnya masuk?">Kami hitung berapa hari uangmu harus bertahan sampai tanggal ini.</Heading>
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">Sumber uang</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map(([kind, label]) => {
            const on = s.some((x) => x.kind === kind)
            return <Chip key={kind} on={on} icon={on ? Check : undefined} onClick={() => set({ sources: on ? s.filter((x) => x.kind !== kind) : [...s, { kind, amount: 0, nextDate: '', recurring: true }] })}>{label}</Chip>
          })}
        </div>
      </fieldset>
      {s.map((x) => (
        <div key={x.kind} className="space-y-4">
          {s.length > 1 && <h2 className="border-t border-line pt-4 font-bold">{KINDS.find((k) => k[0] === x.kind)![1]}</h2>}
          <div>
            <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Tanggal masuk</span>
            <DateInput label="Tanggal masuk" icon={CalendarDays} value={x.nextDate} min={addDays(today, 1)} onChange={(d) => update(x.kind, { nextDate: d })} />
          </div>
          <label className="block"><span className="mb-1.5 block text-[13px] font-medium">Jumlah</span><AmountInput value={x.amount} onChange={(v) => update(x.kind, { amount: v })} /></label>
          <div className="flex items-center gap-3 rounded-btn border border-line bg-surface px-4 py-3">
            <Repeat size={20} className="text-primary" aria-hidden />
            <div className="flex-1"><p className="font-semibold">Masuk rutin tiap bulan</p>{x.nextDate && <p className="text-[12px] text-muted">{x.recurring ? `Tanggal ${dayOfMonth(x.nextDate)} setiap bulan` : 'Hanya sekali'}</p>}</div>
            <Switch label="Masuk rutin tiap bulan" checked={x.recurring} onChange={(v) => update(x.kind, { recurring: v })} />
          </div>
        </div>
      ))}
      {until && until > today && <p aria-live="polite" className="flex items-center gap-3 rounded-btn bg-soft px-4 py-3.5 font-semibold text-primary"><CalendarDays size={20} className="shrink-0" aria-hidden />Sisa {diffDays(today, until)} hari sampai uang masuk ({fmtRange(today, addDays(until, -1))}).</p>}
    </>
  )
}

const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu']
const QUICK: { chip: string; name: string; category: Slug; recurrence: Recurrence; source: 'routine' | 'organization' }[] = [
  { chip: 'Laundry', name: 'Laundry bulanan', category: 'laundry', recurrence: 'monthly', source: 'routine' },
  { chip: 'Transport', name: 'Transport tambahan', category: 'transport', recurrence: 'weekly', source: 'routine' },
  { chip: 'Iuran', name: 'Iuran himpunan', category: 'iuran', recurrence: 'once', source: 'organization' },
  { chip: 'Kos', name: 'Kos', category: 'lainnya', recurrence: 'monthly', source: 'routine' },
  { chip: 'Pulsa', name: 'Pulsa & internet', category: 'lainnya', recurrence: 'monthly', source: 'routine' },
]
const blank = (o: Partial<ObligationInput>): ObligationInput => ({ name: '', category: 'lainnya', amount: 0, dueDate: '', recurrence: 'once', source: 'routine', ...o })

function schedule(o: ObligationInput, until: Day) {
  const due = occurrences([o], until).map((x) => fmtDay(x.due))
  if (o.recurrence === 'once') return `Sekali · ${fmtShort(o.dueDate)}`
  const each = o.recurrence === 'weekly' ? `Tiap ${DAYS[weekday(o.dueDate)]}` : `Tiap tgl ${dayOfMonth(o.dueDate)}`
  return due.length > 1 ? `${each} · ${due.length > 3 ? `${due.length} kali` : due.join(' & ')}` : `${each} · berikutnya ${fmtDay(o.dueDate)}`
}
const times = (o: ObligationInput, until: Day) => { const n = occurrences([o], until).length; return n > 1 ? `${n}× ${rupiah(o.amount)}` : rupiah(o.amount) }

const TotalBar = ({ until, amount, note }: { until: Day; amount: number; note?: string }) => (
  <div aria-live="polite" className="rounded-btn bg-primary px-5 py-4 text-surface"><div className="flex items-center justify-between"><span>Wajib sampai {fmtDay(until)}</span><span className="text-[17px] font-bold">{rupiah(amount)}</span></div>{note && <p className="mt-0.5 text-[12px] text-[#dde6df]">{note}</p>}</div>
)

function Needs({ draft, set, today, until }: StepProps) {
  const [edit, setEdit] = useState<{ at: number | null; o: ObligationInput } | null>(null)
  const list = draft.obligations
  return (
    <>
      <Heading title="Ada kebutuhan wajib yang belum dibayar?">Uang untuk ini kami sisihkan dulu, supaya saldo yang terlihat tidak menipu.</Heading>
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">Tambah cepat</legend>
        <div className="flex flex-wrap gap-2">
          {QUICK.map(({ chip, ...q }) => {
            const at = list.findIndex((o) => o.name === q.name)
            return <Chip key={chip} on={at >= 0} icon={at >= 0 ? Check : Plus} onClick={() => (at >= 0 ? set({ obligations: list.filter((_, i) => i !== at) }) : setEdit({ at: null, o: blank(q) }))}>{chip}</Chip>
          })}
        </div>
      </fieldset>
      {list.length > 0 && (
        <Card className="py-1!">
          {list.map((o, i) => (
            <button key={i} type="button" className="block w-full border-t border-line text-left first:border-t-0" onClick={() => setEdit({ at: i, o })}>
              <Row icon={CATEGORY_ICON[o.category]} tone={o.source === 'organization' ? 'warn' : 'ok'} title={o.name} sub={schedule(o, until)} right={times(o, until)} />
            </button>
          ))}
        </Card>
      )}
      <button type="button" onClick={() => setEdit({ at: null, o: blank({}) })} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-btn border border-dashed border-[#b9c2b8] font-semibold text-primary hover:bg-hint"><Plus size={18} aria-hidden />Tambah kebutuhan lain</button>
      <TotalBar until={until} amount={total(list, until)} />
      {edit && <ObligationSheet title={edit.at === null ? 'Tambah kebutuhan' : 'Ubah kebutuhan'} initial={edit.o} min={today} onClose={() => setEdit(null)}
        onSave={(o) => { set({ obligations: edit.at === null ? [...list, o] : list.map((x, i) => (i === edit.at ? o : x)) }); setEdit(null) }}
        extra={edit.at !== null && <Button variant="danger" className="w-full" onClick={() => { set({ obligations: list.filter((_, i) => i !== edit.at) }); setEdit(null) }}>Hapus</Button>} />}
    </>
  )
}

const EVENTS: { chip: string; name: string; tag: EventInput['tag'] }[] = [
  { chip: 'UTS', name: 'UTS', tag: 'academic' }, { chip: 'UAS', name: 'UAS', tag: 'academic' }, { chip: 'Praktikum', name: 'Praktikum', tag: 'academic' },
  { chip: 'Tugas kelompok', name: 'Tugas kelompok', tag: 'academic' }, { chip: 'Kegiatan organisasi', name: 'Kegiatan organisasi', tag: 'organization' },
]
function Academic({ draft, set, today, until }: StepProps) {
  const [event, setEvent] = useState<EventInput | null>(null)
  const [cost, setCost] = useState<{ event: number; at: number | null; o: ObligationInput } | null>(null)
  const evs = draft.events
  const setCosts = (i: number, costs: ObligationInput[]) => set({ events: evs.map((e, k) => (k === i ? { ...e, costs } : e)) })
  const academic = total(evs.flatMap((e) => e.costs), until)
  return (
    <>
      <Heading title="Ada jadwal kuliah yang butuh biaya?">Opsional. Biaya menjelang ujian, praktikum, atau kegiatan organisasi ikut dihitung sebelum anggaran harian dibagi.</Heading>
      {evs.map(({ event: e, costs }, i) => (
        <Card key={i}>
          <div className="mb-3 flex items-center gap-3">
            <IconTile icon={e.tag === 'academic' ? GraduationCap : Users} tone="warn" />
            <div className="min-w-0 flex-1"><h2 className="truncate text-[16px] font-bold">{e.name}</h2><p className="text-[12px] text-muted">{e.startDate === e.endDate ? fmtFull(e.startDate) : `${fmtShort(e.startDate)} – ${fmtShort(e.endDate)}`}</p></div>
            <button type="button" aria-label={`Hapus ${e.name}`} onClick={() => set({ events: evs.filter((_, k) => k !== i) })} className="grid size-11 place-items-center rounded-full text-muted hover:bg-hint"><X size={18} aria-hidden /></button>
          </div>
          {costs.map((o, k) => (
            <button key={k} type="button" onClick={() => setCost({ event: i, at: k, o })} className="mb-2 flex w-full items-center justify-between gap-3 rounded-btn bg-bg px-4 py-3 text-left">
              <span><span className="block font-semibold">{o.name}</span><span className="text-[12px] text-muted">{fmtShort(o.dueDate)}</span></span><span className="font-bold">{rupiah(o.amount)}</span>
            </button>
          ))}
          <button type="button" className="flex min-h-11 items-center gap-2 text-[13px] font-semibold text-primary"
            onClick={() => setCost({ event: i, at: null, o: blank({ category: e.tag === 'academic' ? 'fotokopi' : 'iuran', source: e.tag, dueDate: e.startDate }) })}><Plus size={16} aria-hidden />Tambah estimasi biaya</button>
        </Card>
      ))}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">{evs.length ? 'Tambah kegiatan lain' : 'Tambah kegiatan'}</legend>
        <div className="flex flex-wrap gap-2">
          {EVENTS.map((e) => <Chip key={e.chip} icon={Plus} onClick={() => setEvent({ name: e.name, tag: e.tag, startDate: '', endDate: '' })}>{e.chip}</Chip>)}
        </div>
      </fieldset>
      <TotalBar until={until} amount={total(allCosts(draft), until)} note={academic ? `Termasuk ${rupiah(academic)} dari jadwal akademik` : undefined} />
      {event && <EventSheet initial={event} min={today} onClose={() => setEvent(null)} onSave={(e) => { set({ events: [...evs, { event: e, costs: [] }] }); setEvent(null) }} />}
      {cost && <ObligationSheet title="Estimasi biaya" initial={cost.o} min={today} onClose={() => setCost(null)}
        onSave={(o) => { const c = evs[cost.event].costs; setCosts(cost.event, cost.at === null ? [...c, o] : c.map((x, k) => (k === cost.at ? o : x))); setCost(null) }}
        extra={cost.at !== null && <Button variant="danger" className="w-full" onClick={() => { setCosts(cost.event, evs[cost.event].costs.filter((_, k) => k !== cost.at)); setCost(null) }}>Hapus</Button>} />}
    </>
  )
}

export function FinishButtons({ userId }: { userId: string }) {
  const router = useRouter()
  const [busy, run] = useAction()
  return (
    <div className="mt-auto grid gap-1 border-t border-line pt-4">
      <Button busy={busy} onClick={() => run(() => finishSetup(), () => { sessionStorage.removeItem(storageKey(userId)); router.push('/') })}>Mulai pakai</Button>
      <Button variant="ghost" disabled={busy} onClick={() => router.push('/onboarding/saldo')}>Ubah data</Button>
    </div>
  )
}
