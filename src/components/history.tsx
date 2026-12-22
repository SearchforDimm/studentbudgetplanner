'use client'

import { ArrowDownLeft, Funnel, Search } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition } from 'react'
import { CATEGORIES, categoryName, type Slug } from '@/lib/categories'
import type { Tx } from '@/lib/data'
import { addDays, fmtShort, type Day } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { useCatat } from './catat'
import { CATEGORY_ICON } from './icons'
import { Button, Card, Chip, Row, Segmented, Sheet, inputClass } from './ui'

type Filters = { q: string; category?: Slug; type?: 'expense' | 'income'; all: boolean }

export function HistoryFilters(f: Filters) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const [text, setText] = useState(f.q)
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const go = (p: Partial<Filters>) => {
    clearTimeout(timer.current)
    const n = { ...f, q: text, ...p }
    const qs = new URLSearchParams({ ...(n.q.trim() && { q: n.q.trim() }), ...(n.category && { kategori: n.category }), ...(n.type && { jenis: n.type }), ...(n.all && { periode: 'semua' }) }).toString()
    start(() => router.replace(qs ? `/riwayat?${qs}` : '/riwayat', { scroll: false }))
  }
  const active = !!f.type || f.all
  return (
    <div className="space-y-3" aria-busy={pending}>
      <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); go({}) }}>
        <label className="relative flex-1"><span className="sr-only">Cari transaksi</span><Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-primary" aria-hidden />
          <input type="search" value={text} maxLength={80} placeholder="Cari transaksi" className={`${inputClass} pl-11!`}
            onChange={(e) => { const q = e.target.value; setText(q); clearTimeout(timer.current); timer.current = setTimeout(() => go({ q }), 350) }} /></label>
        <button type="button" onClick={() => setOpen(true)} aria-label={active ? 'Filter lanjutan, aktif' : 'Filter lanjutan'} className={`grid size-[52px] place-items-center rounded-full border ${active ? 'border-primary bg-primary text-surface' : 'border-line bg-surface text-primary'}`}><Funnel size={18} aria-hidden /></button>
      </form>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1 [scrollbar-width:none]" role="group" aria-label="Kategori">
        <Chip on={!f.category} onClick={() => go({ category: undefined })}>Semua</Chip>
        {CATEGORIES.map((c) => <Chip key={c.slug} on={f.category === c.slug} onClick={() => go({ category: c.slug, type: undefined })}>{c.name}</Chip>)}
      </div>
      {open && (
        <Sheet title="Filter" onClose={() => setOpen(false)}>
          <div className="space-y-5">
            <Segmented label="Jenis" value={f.type ?? 'all'} onChange={(v) => go({ type: v === 'all' ? undefined : v, ...(v === 'income' && { category: undefined }) })} options={[['all', 'Semua'], ['expense', 'Keluar'], ['income', 'Masuk']] as const} />
            <Segmented label="Periode" value={f.all ? 'all' : 'now'} onChange={(v) => go({ all: v === 'all' })} options={[['now', 'Periode ini'], ['all', 'Semua waktu']] as const} />
            <Button className="w-full" onClick={() => setOpen(false)}>Lihat hasil</Button>
          </div>
        </Sheet>
      )}
    </div>
  )
}

export function HistoryGroups({ items, today }: { items: (Tx & { dayTotal: number })[]; today: Day }) {
  const open = useCatat()
  const days = [...new Set(items.map((t) => t.day))]
  return days.map((d) => {
    const list = items.filter((t) => t.day === d)
    const prefix = d === today ? 'Hari ini · ' : d === addDays(today, -1) ? 'Kemarin · ' : ''
    return (
      <section key={d}>
        <div className="mb-2 flex justify-between px-1 text-[13px] text-muted"><h2 className="font-medium tracking-normal">{prefix}{fmtShort(d)}</h2><span>{rupiah(list[0].dayTotal)}</span></div>
        <Card className="py-1!">
          {list.map((t) => (
            <button key={t.id} type="button" onClick={() => open({ tx: t })} className="block w-full border-t border-line text-left first:border-t-0">
              <Row icon={t.category ? CATEGORY_ICON[t.category] : ArrowDownLeft} tone={t.category === 'jajan' ? 'warn' : 'ok'} title={t.note || (t.category ? categoryName(t.category) : 'Pemasukan')}
                sub={`${t.category ? categoryName(t.category) : 'Pemasukan'} · ${t.isObligation ? 'Kebutuhan wajib' : t.time}`}
                right={<span className={t.type === 'income' ? 'text-primary' : ''}>{t.type === 'income' ? `+${rupiah(t.amount)}` : rupiah(-t.amount)}</span>} />
            </button>
          ))}
        </Card>
      </section>
    )
  })
}
