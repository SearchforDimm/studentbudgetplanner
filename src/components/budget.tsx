'use client'

import { Bell, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { applyPreset, setAdaptive, setAlerts, setLimit } from '@/app/actions'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import type { Alerts } from '@/lib/data'
import { rupiah } from '@/lib/format'
import { PRESETS, type Preset, type Usage } from '@/lib/runway/budget'
import { CATEGORY_ICON } from './icons'
import { AmountInput, Badge, Button, Card, CardTitle, Chip, Field, IconTile, Progress, Sheet, Switch } from './ui'
import { useAction } from './use-action'

export function SplitCalculator({ total, preset, limits }: { total: number; preset: Preset; limits: { slug: Slug; limit: number }[] }) {
  const [pick, setPick] = useState(preset)
  const [amount, setAmount] = useState(total)
  const [editing, setEditing] = useState(false)
  const [busy, run] = useAction()
  const changed = pick !== preset || amount !== total
  const sum = (kind: 'need' | 'want') => limits.filter((l) => CATEGORIES.find((c) => c.slug === l.slug)!.kind === kind).reduce((s, l) => s + l.limit, 0)
  const p = PRESETS[pick]
  const need = changed ? Math.round(amount * p.need) : sum('need'), want = changed ? Math.round(amount * p.want) : sum('want')
  const parts = [['Kebutuhan', need, 'bg-primary xl:bg-mint'], ['Keinginan (jajan & ngopi)', want, 'bg-amber'], ['Tabungan & dana darurat', Math.max(0, amount - need - want), 'bg-mint xl:bg-[#8fb09d]']] as const
  return (
    <Card className="xl:rounded-none xl:border-0 xl:border-t xl:border-white/15 xl:bg-transparent xl:p-0 xl:pt-4">
      <div className="mb-3 flex items-center justify-between"><CardTitle className="xl:text-[15px]">Kalkulator pembagian</CardTitle><button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className="-my-2 min-h-11 px-2 text-[13px] font-semibold text-primary xl:text-surface">Ubah</button></div>
      {editing && <Field label="Total anggaran periode ini" className="mb-3"><AmountInput value={amount} onChange={setAmount} className="xl:text-ink" /></Field>}
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Gaya pembagian">
        {(Object.keys(PRESETS) as Preset[]).map((k) => <Chip key={k} on={pick === k} icon={pick === k ? Check : undefined} onClick={() => setPick(k)} className={`justify-center px-2! ${pick === k ? 'xl:border-surface! xl:bg-surface! xl:text-primary!' : 'xl:border-transparent! xl:bg-white/10! xl:text-surface!'}`}>{PRESETS[k].name}</Chip>)}
      </div>
      <div className="my-3 flex h-2.5 gap-0.5" aria-hidden>{parts.map(([k, v, c]) => v > 0 && <span key={k} className={`rounded-sm ${c}`} style={{ flexGrow: v, flexBasis: 0 }} />)}</div>
      <dl className="space-y-1 text-[13px]">
        {parts.map(([k, v, c]) => <div key={k} className="flex items-center gap-2"><span className={`size-2.5 rounded-[3px] ${c}`} aria-hidden /><dt className="flex-1">{k}</dt><dd className="font-semibold">{rupiah(v)} · {amount ? Math.round((v / amount) * 100) : 0}%</dd></div>)}
      </dl>
      {changed && (
        <div className="mt-4 space-y-2">
          <p className="text-[13px] text-muted xl:text-[#dde6df]">Menerapkan ini mengganti semua batas per kategori di bawah.</p>
          <Button className="w-full xl:bg-surface xl:text-primary xl:hover:bg-soft" busy={busy} disabled={!amount} onClick={() => run(() => applyPreset(pick, amount), () => toast.success('Pembagian anggaran diperbarui'))}>Terapkan {p.name}</Button>
        </div>
      )}
    </Card>
  )
}

export function CategoryLimits({ usage }: { usage: Usage[] }) {
  const [edit, setEdit] = useState<Usage | null>(null)
  const spent = usage.reduce((s, u) => s + u.spent, 0), limit = usage.reduce((s, u) => s + u.limit, 0)
  return (
    <Card className="pb-2!">
      <div className="mb-1 flex items-baseline justify-between gap-2"><CardTitle>Batas per kategori</CardTitle><span className="text-[12px] text-muted">{rupiah(spent)} / {rupiah(limit)}</span></div>
      {usage.map((u) => (
        <button key={u.slug} type="button" onClick={() => setEdit(u)}
          className="grid w-full grid-cols-[40px_1fr_auto] items-center gap-x-3 gap-y-2.5 border-t border-line py-3 text-left lg:grid-cols-[150px_1fr_190px_72px] lg:py-3.5 lg:hover:bg-hint">
          <span className="lg:hidden"><IconTile icon={CATEGORY_ICON[u.slug]} tone={u.level} /></span>
          <span className="min-w-0 lg:contents"><span className="block truncate font-semibold"><span className="sr-only">Ubah batas </span>{categoryName(u.slug)}</span><span className="block text-[12px] text-muted lg:order-2 lg:text-right lg:text-[13px]">{rupiah(u.spent)} dari {rupiah(u.limit)}</span></span>
          <span className="text-right lg:order-3">{u.level !== 'ok' || !u.badge.endsWith('%') ? <Badge tone={u.level}>{u.badge}</Badge> : <span className="px-2.5 text-[13px] font-medium">{u.badge}</span>}</span>
          <span className="col-span-3 lg:order-1 lg:col-span-1"><Progress value={u.pct} tone={u.level} label={`Pemakaian ${categoryName(u.slug)}`} /></span>
        </button>
      ))}
      {edit && <LimitSheet usage={edit} onClose={() => setEdit(null)} />}
    </Card>
  )
}
function LimitSheet({ usage: u, onClose }: { usage: Usage; onClose: () => void }) {
  const [limit, set] = useState(u.limit)
  const [busy, run] = useAction()
  return (
    <Sheet title={`Batas ${categoryName(u.slug)}`} onClose={onClose}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => setLimit(u.slug, limit), () => { onClose(); toast.success('Batas diperbarui') }) }}>
        <Field label="Batas untuk periode ini"><AmountInput value={limit} onChange={set} /></Field>
        <p className="text-[13px] text-muted">Sudah terpakai {rupiah(u.spent)}{u.reserved ? `, dan ${rupiah(u.reserved)} disisihkan untuk tagihan` : ''}.</p>
        <Button type="submit" className="w-full" busy={busy}>Simpan batas</Button>
      </form>
    </Sheet>
  )
}

/** Simpan langsung saat digeser; kembali ke posisi semula kalau gagal. */
export function useAlerts(initial: Alerts) {
  const [, run] = useAction()
  const [v, setV] = useState(initial)
  const change = (p: Partial<Alerts>) => { const n = { ...v, ...p }; setV(n); run(async () => { const r = await setAlerts(n); if (!r.ok) setV(v); return r }) }
  return [v, change] as const
}

export function AlertToggles({ alerts }: { alerts: Alerts }) {
  const [v, change] = useAlerts(alerts)
  return (
    <Card>
      <CardTitle className="mb-2 flex items-center gap-2"><Bell size={18} className="text-primary" aria-hidden />Peringatan anggaran</CardTitle>
      {([['warn80', 'Saat kategori mencapai 80%', 'Ditandai oker sebagai peringatan dini', 'bg-amber'], ['warn100', 'Saat kategori mencapai 100%', 'Ditandai terakota, kategori dianggap habis', 'bg-danger'],
        ['weekly', 'Ringkasan tiap Minggu malam', 'Sisa uang dan agenda minggu depan, di Beranda', 'bg-primary']] as const).map(([k, title, sub, dot]) => (
        <div key={k} className="flex items-center gap-3 border-t border-line py-3">
          <span className={`size-2.5 shrink-0 rounded-full ${dot}`} aria-hidden /><div className="flex-1"><p className="font-semibold">{title}</p><p className="text-[12px] text-muted">{sub}</p></div>
          <Switch label={title} checked={v[k]} onChange={(on) => change({ [k]: on })} />
        </div>
      ))}
    </Card>
  )
}

export function AdaptiveButton({ on }: { on: boolean }) {
  const [busy, run] = useAction()
  return <Button className="w-full xl:w-auto" variant={on ? 'outline' : 'primary'} busy={busy} onClick={() => run(() => setAdaptive(!on), () => toast.success(on ? 'Batas harian kembali rata' : 'Batas harian mengikuti pola kuliahmu'))}>{on ? 'Berhenti pakai saran ini' : 'Pakai saran ini'}</Button>
}
