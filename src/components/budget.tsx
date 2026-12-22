'use client'

import { Bell, Check } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { applyPreset, setAdaptive, setAlerts, setLimit } from '@/app/actions'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import { rupiah } from '@/lib/format'
import { PRESETS, type Preset, type Usage } from '@/lib/runway/budget'
import { CATEGORY_ICON } from './icons'
import { AmountInput, Badge, Button, Card, CardTitle, Chip, Field, Progress, Row, Sheet, Switch } from './ui'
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
  const parts = [['Kebutuhan', need, 'bg-primary'], ['Keinginan (jajan & ngopi)', want, 'bg-amber'], ['Tabungan & dana darurat', Math.max(0, amount - need - want), 'bg-mint']] as const
  return (
    <Card>
      <div className="mb-3 flex items-center justify-between"><CardTitle>Kalkulator pembagian</CardTitle><button type="button" onClick={() => setEditing(!editing)} aria-expanded={editing} className="-my-2 min-h-11 px-2 text-[13px] font-semibold text-primary">Ubah</button></div>
      {editing && <Field label="Total anggaran periode ini" className="mb-3"><AmountInput value={amount} onChange={setAmount} /></Field>}
      <div className="grid grid-cols-3 gap-2" role="group" aria-label="Gaya pembagian">
        {(Object.keys(PRESETS) as Preset[]).map((k) => <Chip key={k} on={pick === k} icon={pick === k ? Check : undefined} onClick={() => setPick(k)} className="justify-center px-2!">{PRESETS[k].name}</Chip>)}
      </div>
      <div className="my-3 flex h-2.5 gap-0.5" aria-hidden>{parts.map(([k, v, c]) => v > 0 && <span key={k} className={`rounded-sm ${c}`} style={{ flexGrow: v, flexBasis: 0 }} />)}</div>
      <dl className="space-y-1 text-[13px]">
        {parts.map(([k, v, c]) => <div key={k} className="flex items-center gap-2"><span className={`size-2.5 rounded-[3px] ${c}`} aria-hidden /><dt className="flex-1">{k}</dt><dd className="font-semibold">{rupiah(v)} · {amount ? Math.round((v / amount) * 100) : 0}%</dd></div>)}
      </dl>
      {changed && (
        <div className="mt-4 space-y-2">
          <p className="text-[13px] text-muted">Menerapkan ini mengganti semua batas per kategori di bawah.</p>
          <Button className="w-full" busy={busy} disabled={!amount} onClick={() => run(() => applyPreset(pick, amount), () => toast.success('Pembagian anggaran diperbarui'))}>Terapkan {p.name}</Button>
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
        <button key={u.slug} type="button" onClick={() => setEdit(u)} className="block w-full border-t border-line text-left">
          <Row icon={CATEGORY_ICON[u.slug]} tone={u.level} title={categoryName(u.slug)} sub={`${rupiah(u.spent)} dari ${rupiah(u.limit)}`}
            right={u.level !== 'ok' || !u.badge.endsWith('%') ? <Badge tone={u.level}>{u.badge}</Badge> : <span className="text-[13px] font-medium">{u.badge}</span>}>
            <div className="mt-2.5"><Progress value={u.pct} tone={u.level} label={`Pemakaian ${categoryName(u.slug)}`} /></div>
          </Row>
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

export function AlertToggles({ warn80, warn100 }: { warn80: boolean; warn100: boolean }) {
  const [, run] = useAction()
  const [v, setV] = useState({ warn80, warn100 })
  const change = (p: Partial<typeof v>) => { const old = v, n = { ...v, ...p }; setV(n); run(async () => { const r = await setAlerts(n.warn80, n.warn100); if (!r.ok) setV(old); return r }) }
  return (
    <Card>
      <CardTitle className="mb-2 flex items-center gap-2"><Bell size={18} className="text-primary" aria-hidden />Peringatan anggaran</CardTitle>
      {([['warn80', 80, 'Ditandai oker sebagai peringatan dini', 'bg-amber'], ['warn100', 100, 'Ditandai terakota, kategori dianggap habis', 'bg-danger']] as const).map(([k, n, sub, dot]) => (
        <div key={k} className="flex items-center gap-3 border-t border-line py-3">
          <span className={`size-2.5 rounded-full ${dot}`} aria-hidden /><div className="flex-1"><p className="font-semibold">Saat kategori mencapai {n}%</p><p className="text-[12px] text-muted">{sub}</p></div>
          <Switch label={`Peringatan saat kategori mencapai ${n}%`} checked={v[k]} onChange={(on) => change({ [k]: on })} />
        </div>
      ))}
    </Card>
  )
}

export function AdaptiveButton({ on }: { on: boolean }) {
  const [busy, run] = useAction()
  return <Button className="w-full" variant={on ? 'outline' : 'primary'} busy={busy} onClick={() => run(() => setAdaptive(!on), () => toast.success(on ? 'Batas harian kembali rata' : 'Batas harian mengikuti pola kuliahmu'))}>{on ? 'Berhenti pakai saran ini' : 'Pakai saran ini'}</Button>
}
