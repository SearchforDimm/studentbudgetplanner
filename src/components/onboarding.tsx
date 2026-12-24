'use client'

import { Building2, CalendarDays, Check, ChevronLeft, ChevronRight, CircleCheck, GraduationCap, Info, Plus, Repeat, ShoppingBag, Smartphone, Users, Wallet, X } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react'
import { toast } from 'sonner'
import { finishSetup, saveSetup, trackStart } from '@/app/actions'
import { signOut } from '@/app/auth-actions'
import type { Slug } from '@/lib/categories'
import { addDays, dayOfMonth, diffDays, fmtDay, fmtFull, fmtRange, fmtShort, weekday, type Day, type Recurrence } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { computeRunway, expandObligations } from '@/lib/runway/runway'
import type { EventInput, ObligationInput, SetupInput } from '@/lib/schemas'
import { STEPS, type Step } from '@/lib/steps'
import { CATEGORY_ICON } from './icons'
import { EventSheet, ObligationSheet } from './obligation-sheet'
import { SegmentBar } from './runway-card'
import { SetupPanel } from './setup-panel'
import { AmountInput, Badge, Button, Card, CardTitle, Chip, DateInput, Field, IconTile, Row, Segmented, Switch, cx, inputClass } from './ui'
import { useAction } from './use-action'

// Jawaban disimpan di sessionStorage per pengguna supaya refresh tidak menghapusnya.
// localStorage hanya diisi kalau pengguna memilih "Simpan & lanjut nanti".
type Draft = SetupInput
const EMPTY: Draft = { balances: { total: 0, cash: 0, bank: 0, ewallet: 0 }, sources: [], obligations: [], events: [] }
const storageKey = (userId: string) => `onboarding:${userId}`
const listeners = new Set<() => void>()
let cached: { raw: string | null; draft: Draft } = { raw: null, draft: EMPTY }

const stored = (userId: string) => sessionStorage.getItem(storageKey(userId)) ?? localStorage.getItem(storageKey(userId))
const forget = (userId: string) => { sessionStorage.removeItem(storageKey(userId)); localStorage.removeItem(storageKey(userId)) }

function read(userId: string): Draft {
  const raw = stored(userId)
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
  useEffect(() => { if (step === 'saldo' && !stored(userId)) void trackStart().catch(() => {}) }, [step, userId])
  if (!draft || missing) return <main data-wide className="min-h-dvh" aria-busy />

  const go = (to: string) => router.push(`/onboarding/${to}`)
  const submit = (d: Draft) => run(() => saveSetup(d), () => go('hasil'))
  const until = nextDate(draft)
  const props = { draft, set, today, until: until ?? today }
  const later = () => { localStorage.setItem(storageKey(userId), JSON.stringify(draft)); toast.success('Jawabanmu tersimpan di perangkat ini') }
  return (
    <main data-wide className="lg:grid lg:min-h-dvh lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <Panel draft={draft} at={at} today={today} />
      <div className="flex min-h-dvh flex-col px-4 pt-5 pb-6 lg:min-h-0 lg:max-w-[1048px] lg:px-10 lg:pt-8 lg:pb-10 xl:px-16">
      <div className="mb-10 hidden min-h-11 items-center gap-4 lg:flex">
        <p className="text-[13px] font-medium">Langkah {at + 1} dari 4</p>
        <div className="flex w-72 gap-1.5" aria-hidden>{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-primary' : 'bg-track'}`} />)}</div>
        <form action={signOut} onSubmit={later} className="ml-auto"><button type="submit" disabled={busy} className="min-h-11 font-semibold text-primary disabled:opacity-50">Simpan & lanjut nanti</button></form>
      </div>
      <div className="mb-6 flex items-center gap-4 lg:hidden">
        <button type="button" aria-label="Kembali" disabled={at === 0} onClick={() => go(STEPS[at - 1])} className="grid size-11 place-items-center rounded-full border border-line bg-surface text-primary disabled:opacity-40"><ChevronLeft size={20} aria-hidden /></button>
        <div className="flex flex-1 gap-1.5" aria-hidden>{STEPS.map((s, i) => <span key={s} className={`h-1.5 flex-1 rounded-full ${i <= at ? 'bg-primary' : 'bg-track'}`} />)}</div>
        <p className="text-[12px] font-medium">Langkah {at + 1} dari 4</p>
      </div>
      <div className={cx('flex-1 space-y-4 lg:flex-none lg:space-y-6', at < 2 && 'lg:max-w-[760px]')}>
        {step === 'saldo' && <Balance {...props} />}
        {step === 'uang-masuk' && <Income {...props} />}
        {step === 'kebutuhan' && <Needs {...props} />}
        {step === 'akademik' && <Academic {...props} />}
      </div>
      <div className={cx('mt-6 grid gap-1 border-t border-line pt-4 lg:flex lg:flex-row-reverse lg:gap-3', at < 2 && 'lg:max-w-[760px]')}>
        <Button className="lg:px-7!" busy={busy} disabled={step === 'uang-masuk' && !sourcesReady(draft, today)} onClick={() => (at === 3 ? submit(draft) : go(STEPS[at + 1]))}>{at === 3 ? <><span className="lg:hidden">Lanjut</span><span className="hidden lg:inline">Lihat hasil</span></> : 'Lanjut'}<ChevronRight size={18} className="hidden lg:block" aria-hidden /></Button>
        {at === 3 && draft.events.length > 0 && <Button variant="ghost" disabled={busy} onClick={() => { set({ events: [] }); submit({ ...draft, events: [] }) }}>Lewati dulu</Button>}
        <Button variant="outline" className="mr-auto hidden! lg:inline-flex!" disabled={at === 0 || busy} onClick={() => go(STEPS[at - 1])}><ChevronLeft size={18} aria-hidden />Kembali</Button>
      </div>
      </div>
    </main>
  )
}

function Panel({ draft, at, today }: { draft: Draft; at: number; today: Day }) {
  const ready = sourcesReady(draft, today), until = nextDate(draft), balance = draft.balances.total
  const next = ready ? draft.sources.find((s) => s.nextDate === until)! : null
  const needs = until ? total(draft.obligations, until) : 0, academic = until ? total(draft.events.flatMap((e) => e.costs), until) : 0
  const r = next && computeRunway({ today, balance, nextIncomeDate: next.nextDate, reserved: needs + academic, recentDailySpend: [], spentToday: 0 })
  const n = draft.obligations.length
  const done = [rupiah(balance), next ? fmtShort(next.nextDate) : '', n ? `${n} kebutuhan` : 'tidak ada', '']
  const subs = ['Tunai, rekening, e-wallet', 'Tanggal & jumlah kiriman', 'Laundry, transport, iuran', 'Opsional · UTS, praktikum'].map((s, i) => (i < at ? `Selesai · ${done[i]}` : s))
  return (
    <SetupPanel title="Siapkan daya tahan uangmu" text="4 langkah, sekitar 2 menit. Semua data bisa diubah lagi kapan saja." at={at} subs={subs}>
      <section aria-label="Ringkasan sementara" className="rounded-card border border-white/20 bg-white/8 p-4.5">
        <h2 className="mb-1 font-bold">Ringkasan sementara</h2>
        <dl className="text-[13px]">
          {([['Saldo', balance ? rupiah(balance) : '—'], ['Uang masuk', next ? `${rupiah(next.amount)} · ${fmtDay(next.nextDate)}` : '—'], ['Kebutuhan wajib', needs ? rupiah(-needs) : '—'], ['Jadwal akademik', academic ? rupiah(-academic) : '—']] as const).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-white/12 py-2"><dt className="text-[#dde6df]">{k}</dt><dd className="font-bold">{v}</dd></div>)}
        </dl>
        <p className="mt-3 text-[12px] text-[#dde6df]">Perkiraan daya tahan</p>
        <p className="text-[15px] font-bold">{!r ? 'Isi langkah 2 untuk melihatnya' : r.freeMoney > 0 ? `${r.daysToIncome} hari · ${rupiah(r.safeDailyLimit)}/hari` : 'Saldo belum cukup'}</p>
        {r && <p className="text-[12px] text-[#dde6df]">{r.reserved ? `Uang bebas ${rupiah(r.freeMoney)}` : 'Belum dikurangi kebutuhan wajib'}</p>}
      </section>
    </SetupPanel>
  )
}

type StepProps = { draft: Draft; set: (p: Partial<Draft>) => void; today: Day; until: Day }
const Heading = ({ title, optional, children }: { title: string; optional?: boolean; children: ReactNode }) => <div className="lg:max-w-[720px]"><div className="flex flex-wrap items-center gap-3"><h1 className="text-[24px] leading-tight font-extrabold lg:text-[32px]">{title}</h1>{optional && <span className="hidden lg:block"><Badge>Opsional</Badge></span>}</div><p className="mt-1.5 text-muted lg:text-[16px]">{children}</p></div>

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
        <div className="mb-2 flex items-center justify-between lg:mb-3"><h2 className="font-bold lg:text-[16px]">Rinci per sumber</h2><Badge>Opsional</Badge></div>
        <div className="lg:grid lg:grid-cols-3 lg:gap-4">{([['cash', 'Tunai', Wallet], ['bank', 'Rekening bank', Building2], ['ewallet', 'E-wallet', Smartphone]] as const).map(([k, label, icon]) => (
          <label key={k} className="flex items-center gap-3 border-t border-line py-2 lg:block lg:border-0 lg:py-0">
            <span className="lg:hidden"><IconTile icon={icon} /></span><span className="flex-1 font-medium lg:mb-1.5 lg:block lg:text-[13px]">{label}</span>
            <AmountInput value={b[k]} onChange={(v) => setPart({ [k]: v })} className="font-bold! max-lg:min-h-11! max-lg:w-36! max-lg:border-transparent! max-lg:bg-transparent! max-lg:px-2! max-lg:text-right" />
          </label>
        ))}</div>
        {b.cash + b.bank + b.ewallet > 0 && <p className="mt-4 hidden items-center gap-2.5 rounded-xl bg-soft px-4 py-2.5 text-[13px] font-semibold text-primary lg:flex"><CircleCheck size={16} aria-hidden />Total rincian {rupiah(b.total)}, sama dengan saldo total.</p>}
      </Card>
      <p className="flex gap-2.5 rounded-btn bg-hint px-4 py-3 text-[13px] text-muted"><Info size={18} className="shrink-0 text-primary" aria-hidden />Saldo bisa diperbarui kapan saja dari Akun kalau ada uang masuk atau keluar yang lupa dicatat.</p>
    </>
  )
}

const KINDS = [['parents', 'Kiriman orang tua'], ['scholarship', 'Beasiswa'], ['parttime', 'Kerja part-time'], ['other', 'Sumber lain']] as const
function Income({ draft, set, today }: StepProps) {
  const s = draft.sources
  const update = (kind: string, p: Partial<Draft['sources'][number]>) => set({ sources: s.map((x) => (x.kind === kind ? { ...x, ...p } : x)) })
  const until = nextDate(draft)
  return (
    <>
      <Heading title="Kapan uang berikutnya masuk?">Kami hitung berapa hari uangmu harus bertahan sampai tanggal ini.</Heading>
      <div className="space-y-4 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:p-6">
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">Sumber uang</legend>
        <div className="flex flex-wrap gap-2">
          {KINDS.map(([kind, label]) => {
            const on = s.some((x) => x.kind === kind)
            return <Chip key={kind} on={on} icon={on ? Check : kind === 'other' ? Plus : undefined} className={!on && kind === 'other' ? 'border-dashed border-[#b9c2b8]!' : ''} onClick={() => set({ sources: on ? s.filter((x) => x.kind !== kind) : [...s, { kind, amount: 0, nextDate: '', recurring: true }] })}>{label}</Chip>
          })}
        </div>
      </fieldset>
      {s.map((x) => (
        <div key={x.kind} className="space-y-4 lg:grid lg:grid-cols-2 lg:gap-4 lg:space-y-0">
          {s.length > 1 && <h2 className="border-t border-line pt-4 font-bold lg:col-span-2">{KINDS.find((k) => k[0] === x.kind)![1]}</h2>}
          <div>
            <span className="mb-1.5 block text-[13px] font-medium" aria-hidden>Tanggal masuk</span>
            <DateInput label="Tanggal masuk" icon={CalendarDays} value={x.nextDate} min={addDays(today, 1)} onChange={(d) => update(x.kind, { nextDate: d })} />
          </div>
          <label className="block"><span className="mb-1.5 block text-[13px] font-medium">Jumlah</span><AmountInput value={x.amount} onChange={(v) => update(x.kind, { amount: v })} /></label>
          <div className="flex items-center gap-3 rounded-btn border border-line bg-surface px-4 py-3 lg:col-span-2">
            <Repeat size={20} className="text-primary" aria-hidden />
            <div className="flex-1"><p className="font-semibold">Masuk rutin tiap bulan</p>{x.nextDate && <p className="text-[12px] text-muted">{x.recurring ? <>Tanggal {dayOfMonth(x.nextDate)} setiap bulan<span className="hidden lg:inline"> · periode berikutnya otomatis dibuat</span></> : 'Hanya sekali'}</p>}</div>
            <Switch label="Masuk rutin tiap bulan" checked={x.recurring} onChange={(v) => update(x.kind, { recurring: v })} />
          </div>
        </div>
      ))}
      </div>
      {until && until > today && (
        <Card className="hidden lg:block">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[16px] font-bold">Uangmu harus bertahan</h2><b className="text-[13px] text-primary">{diffDays(today, until)} hari · {fmtRange(today, addDays(until, -1))}</b></div>
          <SegmentBar total={diffDays(today, until)} filled={diffDays(today, until)} color="bg-primary" />
          <p className="mt-2.5 flex justify-between text-[12px] text-muted"><span>Hari ini, {fmtShort(today)}</span><span>Uang masuk {fmtShort(until)}</span></p>
        </Card>
      )}
      {until && until > today && <p aria-live="polite" className="flex items-center gap-3 rounded-btn bg-soft px-4 py-3.5 font-semibold text-primary lg:hidden"><CalendarDays size={20} className="shrink-0" aria-hidden />Sisa {diffDays(today, until)} hari sampai uang masuk ({fmtRange(today, addDays(until, -1))}).</p>}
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
  <div aria-live="polite" className="flex items-center justify-between gap-3 rounded-btn bg-primary px-5 py-4 text-surface"><div><p className="lg:font-semibold">Wajib sampai {fmtDay(until)}</p>{note && <p className="mt-0.5 text-[12px] text-[#dde6df]">{note}</p>}</div><p className="text-[17px] font-bold lg:text-[22px] lg:font-extrabold">{rupiah(amount)}</p></div>
)

function Needs({ draft, set, today, until }: StepProps) {
  const [edit, setEdit] = useState<{ at: number | null; o: ObligationInput } | null>(null)
  const list = draft.obligations
  return (
    <>
      <Heading title="Ada kebutuhan wajib yang belum dibayar?">Uang untuk ini kami sisihkan dulu, supaya saldo yang terlihat tidak menipu.</Heading>
      <div className="grid items-start gap-5 *:min-w-0 xl:grid-cols-[1.45fr_1fr]">
      <div className="space-y-4">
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
            <div key={i} className="flex items-center border-t border-line first:border-t-0">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setEdit({ at: i, o })}>
                <Row icon={CATEGORY_ICON[o.category]} tone={o.source === 'organization' ? 'warn' : 'ok'} title={o.name} sub={schedule(o, until)} right={times(o, until)} />
              </button>
              <button type="button" aria-label={`Hapus ${o.name}`} onClick={() => set({ obligations: list.filter((_, k) => k !== i) })} className="-mr-2 ml-1 hidden size-11 place-items-center rounded-full text-muted hover:bg-hint lg:grid"><X size={16} aria-hidden /></button>
            </div>
          ))}
        </Card>
      )}
      <button type="button" onClick={() => setEdit({ at: null, o: blank({}) })} className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-btn border border-dashed border-[#b9c2b8] font-semibold text-primary hover:bg-hint lg:hidden"><Plus size={18} aria-hidden />Tambah kebutuhan lain</button>
      <TotalBar until={until} amount={total(list, until)} note={`Disisihkan dari saldo ${rupiah(draft.balances.total)}`} />
      </div>
      <NeedForm min={today} onAdd={(o) => set({ obligations: [...list, o] })} />
      </div>
      {edit && <ObligationSheet title={edit.at === null ? 'Tambah kebutuhan' : 'Ubah kebutuhan'} initial={edit.o} min={today} onClose={() => setEdit(null)}
        onSave={(o) => { set({ obligations: edit.at === null ? [...list, o] : list.map((x, i) => (i === edit.at ? o : x)) }); setEdit(null) }}
        extra={edit.at !== null && <Button variant="danger" className="w-full" onClick={() => { set({ obligations: list.filter((_, i) => i !== edit.at) }); setEdit(null) }}>Hapus</Button>} />}
    </>
  )
}

/** Form tambah kebutuhan yang selalu terbuka di desktop; di HP lewat sheet. */
function NeedForm({ min, onAdd }: { min: Day; onAdd: (o: ObligationInput) => void }) {
  const [o, setO] = useState(blank({}))
  return (
    <Card className="hidden lg:block">
      <CardTitle className="mb-3">Tambah kebutuhan lain</CardTitle>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); onAdd({ ...o, name: o.name.trim() }); setO(blank({})) }}>
        <Field label="Nama"><input required maxLength={80} value={o.name} placeholder="mis. Bayar kos" onChange={(e) => setO({ ...o, name: e.target.value })} className={inputClass} /></Field>
        <div className="grid grid-cols-2 gap-3 *:min-w-0">
          <Field label="Biaya"><AmountInput value={o.amount} onChange={(amount) => setO({ ...o, amount })} /></Field>
          <ShortDate label="Tanggal" value={o.dueDate} min={min} onChange={(dueDate) => setO({ ...o, dueDate })} />
        </div>
        <div><p className="mb-1.5 text-[13px] font-medium" aria-hidden>Ulangi</p><Segmented label="Ulangi" value={o.recurrence} onChange={(recurrence) => setO({ ...o, recurrence })} options={[['once', 'Sekali'], ['weekly', 'Mingguan'], ['monthly', 'Bulanan']]} /></div>
        <Button type="submit" variant="outline" className="w-full border-primary!" disabled={!o.name.trim() || !o.amount || !o.dueDate}><Plus size={16} aria-hidden />Tambahkan ke daftar</Button>
      </form>
    </Card>
  )
}
const ShortDate = ({ label, value, min, onChange }: { label: string; value: Day | ''; min: Day; onChange: (d: Day) => void }) =>
  <div><span className="mb-1.5 block text-[13px] font-medium" aria-hidden>{label}</span><DateInput label={label} value={value} min={min} text={value ? fmtShort(value) : undefined} onChange={onChange} /></div>

const EVENTS: { chip: string; short: string; name: string; tag: EventInput['tag'] }[] = [
  { chip: 'UTS', short: 'UTS', name: 'UTS', tag: 'academic' }, { chip: 'UAS', short: 'UAS', name: 'UAS', tag: 'academic' }, { chip: 'Praktikum', short: 'Praktikum', name: 'Praktikum', tag: 'academic' },
  { chip: 'Tugas kelompok', short: 'Tugas', name: 'Tugas kelompok', tag: 'academic' }, { chip: 'Kegiatan organisasi', short: 'Organisasi', name: 'Kegiatan organisasi', tag: 'organization' },
]
const costFor = (e: EventInput, o: Partial<ObligationInput> = {}) => blank({ category: e.tag === 'academic' ? 'fotokopi' : 'iuran', source: e.tag, dueDate: e.startDate, ...o })

function EventForm({ min, onAdd }: { min: Day; onAdd: (e: Draft['events'][number]) => void }) {
  const empty = { kind: EVENTS[0], name: '', startDate: '', endDate: '', cost: 0 }
  const [v, setV] = useState(empty)
  return (
    <Card className="hidden lg:block">
      <CardTitle className="mb-3">Tambah kegiatan</CardTitle>
      <form className="space-y-4" onSubmit={(e) => {
        e.preventDefault()
        const event: EventInput = { name: v.name.trim(), tag: v.kind.tag, startDate: v.startDate, endDate: v.endDate }
        onAdd({ event, costs: v.cost ? [costFor(event, { name: `Biaya ${event.name}`.slice(0, 80), amount: v.cost })] : [] })
        setV(empty)
      }}>
        <fieldset><legend className="mb-2 text-[13px] font-medium">Jenis</legend><div className="flex flex-wrap gap-1.5">{EVENTS.map((k) => <Chip key={k.short} className="px-3.5!" on={k.short === v.kind.short} onClick={() => setV({ ...v, kind: k })}>{k.short}</Chip>)}</div></fieldset>
        <Field label="Nama kegiatan"><input required maxLength={80} value={v.name} placeholder={`mis. ${v.kind.name} Ganjil`} onChange={(e) => setV({ ...v, name: e.target.value })} className={inputClass} /></Field>
        <div className="grid grid-cols-2 gap-3 *:min-w-0">
          <ShortDate label="Mulai" value={v.startDate} min={min} onChange={(d) => setV({ ...v, startDate: d, endDate: v.endDate < d ? d : v.endDate })} />
          <ShortDate label="Selesai" value={v.endDate} min={v.startDate || min} onChange={(d) => setV({ ...v, endDate: d })} />
        </div>
        <Field label="Estimasi biaya"><AmountInput value={v.cost} placeholder="Rp0 · cetak, transport, bahan" onChange={(cost) => setV({ ...v, cost })} /></Field>
        <Button type="submit" variant="outline" className="w-full border-primary!" disabled={!v.name.trim() || !v.startDate || !v.endDate}><Plus size={16} aria-hidden />Tambahkan kegiatan</Button>
      </form>
    </Card>
  )
}
function Academic({ draft, set, today, until }: StepProps) {
  const [event, setEvent] = useState<EventInput | null>(null)
  const [cost, setCost] = useState<{ event: number; at: number | null; o: ObligationInput } | null>(null)
  const evs = draft.events
  const setCosts = (i: number, costs: ObligationInput[]) => set({ events: evs.map((e, k) => (k === i ? { ...e, costs } : e)) })
  const academic = total(evs.flatMap((e) => e.costs), until)
  return (
    <>
      <Heading title="Ada jadwal kuliah yang butuh biaya?" optional><span className="lg:hidden">Opsional. </span>Biaya menjelang ujian, praktikum, atau kegiatan organisasi ikut dihitung sebelum anggaran harian dibagi.</Heading>
      <div className="grid items-start gap-5 *:min-w-0 xl:grid-cols-[1.45fr_1fr]">
      <div className="space-y-4">
      {evs.map(({ event: e, costs }, i) => (
        <Card key={i}>
          <div className="mb-3 flex items-center gap-3">
            <IconTile icon={e.tag === 'academic' ? GraduationCap : Users} tone="warn" />
            <div className="min-w-0 flex-1"><h2 className="truncate text-[16px] font-bold">{e.name}</h2><p className="text-[12px] text-muted">{e.startDate === e.endDate ? fmtFull(e.startDate) : `${fmtShort(e.startDate)} – ${fmtShort(e.endDate)}`}</p></div>
            <span className="hidden lg:block"><Badge tone="warn">{e.tag === 'academic' ? 'Akademik' : 'Organisasi'}</Badge></span>
            <button type="button" aria-label={`Hapus ${e.name}`} onClick={() => set({ events: evs.filter((_, k) => k !== i) })} className="grid size-11 place-items-center rounded-full text-muted hover:bg-hint"><X size={18} aria-hidden /></button>
          </div>
          {costs.map((o, k) => (
            <button key={k} type="button" onClick={() => setCost({ event: i, at: k, o })} className="mb-2 flex w-full items-center justify-between gap-3 rounded-btn bg-bg px-4 py-3 text-left">
              <span><span className="block font-semibold">{o.name}</span><span className="text-[12px] text-muted">{fmtShort(o.dueDate)}</span></span><span className="font-bold">{rupiah(o.amount)}</span>
            </button>
          ))}
          <button type="button" className="flex min-h-11 items-center gap-2 text-[13px] font-semibold text-primary"
            onClick={() => setCost({ event: i, at: null, o: costFor(e) })}><Plus size={16} aria-hidden />Tambah estimasi biaya</button>
        </Card>
      ))}
      <fieldset>
        <legend className="mb-2 text-[13px] font-medium">{evs.length ? 'Tambah kegiatan lain' : 'Tambah kegiatan'}</legend>
        <div className="flex flex-wrap gap-2">
          {EVENTS.map((e) => <Chip key={e.chip} icon={Plus} onClick={() => setEvent({ name: e.name, tag: e.tag, startDate: '', endDate: '' })}>{e.chip}</Chip>)}
        </div>
      </fieldset>
      <TotalBar until={until} amount={total(allCosts(draft), until)} note={academic ? `Termasuk ${rupiah(academic)} dari jadwal akademik` : undefined} />
      </div>
      <EventForm min={today} onAdd={(e) => set({ events: [...evs, e] })} />
      </div>
      {event && <EventSheet initial={event} min={today} onClose={() => setEvent(null)} onSave={(e) => { set({ events: [...evs, { event: e, costs: [] }] }); setEvent(null) }} />}
      {cost && <ObligationSheet title="Estimasi biaya" initial={cost.o} min={today} onClose={() => setCost(null)}
        onSave={(o) => { const c = evs[cost.event].costs; setCosts(cost.event, cost.at === null ? [...c, o] : c.map((x, k) => (k === cost.at ? o : x))); setCost(null) }}
        extra={cost.at !== null && <Button variant="danger" className="w-full" onClick={() => { setCosts(cost.event, evs[cost.event].costs.filter((_, k) => k !== cost.at)); setCost(null) }}>Hapus</Button>} />}
    </>
  )
}

const START = [['/?catat=1', Plus, 'ok', 'Catat pengeluaran pertama'], ['/rencana?tab=agenda', CalendarDays, 'warn', 'Cek agenda biaya'], ['/simulasi', ShoppingBag, 'ok', 'Simulasi sebelum beli']] as const
export function FinishButtons({ userId, agenda }: { userId: string; agenda: string }) {
  const router = useRouter()
  const [busy, run] = useAction()
  const finish = (to: string) => run(() => finishSetup(), () => { forget(userId); router.push(to) })
  const sub = ['Makin rajin mencatat, makin akurat prediksinya.', agenda, 'Lihat efeknya ke batas harian dulu.']
  return (
    <>
      <section aria-label="Mulai dari sini" className="hidden lg:block">
        <h2 className="mb-3 text-[16px] font-bold">Mulai dari sini</h2>
        <div className="grid grid-cols-3 gap-4">{START.map(([to, icon, tone, title], i) => <button key={to} type="button" disabled={busy} onClick={() => finish(to)} className="flex flex-col items-start rounded-card border border-line bg-surface p-4.5 text-left transition-colors hover:bg-hint disabled:opacity-50"><IconTile icon={icon} tone={tone} /><b className="mt-3 block text-[15px]">{title}</b><span className="mt-1 block text-[13px] text-muted">{sub[i]}</span></button>)}</div>
      </section>
      <div className="mt-auto grid gap-1 border-t border-line pt-4 lg:mt-0 lg:flex lg:flex-row-reverse lg:justify-between">
        <Button className="lg:px-7!" busy={busy} onClick={() => finish('/')}>Mulai pakai<ChevronRight size={18} className="hidden lg:block" aria-hidden /></Button>
        <Button variant="ghost" className="lg:border lg:border-line lg:bg-surface" disabled={busy} onClick={() => router.push('/onboarding/saldo')}>Ubah data</Button>
      </div>
    </>
  )
}
