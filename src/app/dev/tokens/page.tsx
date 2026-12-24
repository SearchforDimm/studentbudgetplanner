import { notFound } from 'next/navigation'
import { Badge, Card, CardTitle, Progress } from '@/components/bits'
import { Button, Chip } from '@/components/ui'
import { isLocal } from '@/lib/db'

export const dynamic = 'force-dynamic'
const COLORS = ['bg', 'surface', 'primary', 'primary-dark', 'soft', 'hint', 'segment', 'mint', 'track', 'line', 'ink', 'muted', 'amber', 'amber-soft', 'amber-ink', 'danger', 'danger-light', 'danger-soft', 'danger-ink']

export default function Page() {
  if (!isLocal) notFound()
  return (
    <main className="space-y-4 p-4">
      <h1 className="text-[26px] font-extrabold">Design tokens</h1>
      <Card><CardTitle className="mb-3">Warna</CardTitle><ul className="grid grid-cols-3 gap-3 text-[12px]">{COLORS.map((c) => <li key={c}><span className="mb-1 block h-12 rounded-btn border border-line" style={{ background: `var(--color-${c}, red)` }} />{c}</li>)}</ul></Card>
      <Card className="space-y-3"><CardTitle>Komponen</CardTitle>
        <div className="flex flex-wrap gap-2">{(['primary', 'outline', 'soft', 'ghost', 'danger'] as const).map((v) => <Button key={v} variant={v}>{v}</Button>)}</div>
        <div className="flex gap-2"><Chip on>Aktif</Chip><Chip>Biasa</Chip></div>
        <div className="flex gap-2"><Badge>Aman</Badge><Badge tone="warn">81%</Badge><Badge tone="over">Habis</Badge></div>
        <Progress value={60} label="Contoh ok" /><Progress value={81} tone="warn" label="Contoh oker" /><Progress value={100} tone="over" label="Contoh habis" />
      </Card>
    </main>
  )
}
