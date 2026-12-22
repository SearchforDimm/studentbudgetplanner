import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { HistoryFilters, HistoryGroups } from '@/components/history'
import { CatatButton } from '@/components/catat'
import { Badge, Card } from '@/components/bits'
import { requireUser } from '@/lib/auth'
import { SLUGS, type Slug } from '@/lib/categories'
import { getState, loadHistory } from '@/lib/data'
import { diffDays, fmtRange } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'

export const metadata: Metadata = { title: 'Riwayat transaksi' }
const PAGE = 50

export default async function Page({ searchParams }: PageProps<'/riwayat'>) {
  const p = await searchParams
  const str = (k: string) => (typeof p[k] === 'string' ? p[k] : '')
  const q = str('q').slice(0, 80)
  const category = SLUGS.includes(str('kategori') as Slug) ? (str('kategori') as Slug) : undefined
  const type = str('jenis') === 'expense' || str('jenis') === 'income' ? (str('jenis') as 'expense' | 'income') : undefined
  const all = str('periode') === 'semua'
  const limit = Math.min(1000, Math.max(PAGE, Number(str('n')) || PAGE))
  const s = await getState(), user = await requireUser()
  const { items, more } = await asUser(user.id, (db) => loadHistory(db, s.period, { q, category, type, all, limit }))
  const spent = s.usage.reduce((a, u) => a + u.spent, 0)
  const nextPage = new URLSearchParams({ ...(q && { q }), ...(category && { kategori: category }), ...(type && { jenis: type }), ...(all && { periode: 'semua' }), n: String(limit + PAGE) })
  return (
    <>
      <div>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary"><ChevronLeft size={18} aria-hidden />Beranda</Link>
        <h1 className="text-[22px] font-extrabold">Riwayat transaksi</h1>
      </div>
      <HistoryFilters q={q} category={category} type={type} all={all} />
      <Card>
        <div className="flex items-end justify-between gap-2"><div><h2 className="text-[13px] font-medium tracking-normal">Terpakai periode ini</h2><p className="text-[28px] leading-tight font-extrabold tracking-tight">{rupiah(spent)}</p></div><Badge>{fmtRange(s.period.startDate, s.today)}</Badge></div>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          <Stat k="Rata-rata/hari" v={rupiah(Math.round(spent / (diffDays(s.period.startDate, s.today) + 1)))} />
          <Stat k="7 hari terakhir" v={s.weekAvg === null ? 'Belum ada' : `±${rupiah(s.weekAvg)}/hari`} />
        </dl>
      </Card>
      {items.length ? <HistoryGroups items={items} today={s.today} /> : (
        <Card className="text-center"><h2 className="font-bold">{q || category || type ? 'Tidak ada transaksi yang cocok' : 'Belum ada transaksi'}</h2>
          <p className="mt-1 text-muted">{q || category || type ? 'Coba kata lain, atau hapus filternya.' : 'Transaksi yang kamu catat muncul di sini.'}</p>
          {!(q || category || type) && <CatatButton className="mt-4 w-full">Catat pengeluaran</CatatButton>}</Card>
      )}
      {more && <Link scroll={false} href={`/riwayat?${nextPage}`} className="flex min-h-[52px] items-center justify-center rounded-btn border border-line bg-surface font-semibold text-primary">Muat lebih banyak</Link>}
    </>
  )
}
const Stat = ({ k, v }: { k: string; v: string }) => <div className="rounded-btn bg-hint px-4 py-3"><dt className="text-[12px] text-muted">{k}</dt><dd className="font-bold">{v}</dd></div>
