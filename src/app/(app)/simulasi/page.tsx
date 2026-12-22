import type { Metadata } from 'next'
import { PageHeader } from '@/components/page-header'
import { Simulator } from '@/components/simulator'
import { getState } from '@/lib/data'

export const metadata: Metadata = { title: 'Simulasi' }

export default async function Page({ searchParams }: PageProps<'/simulasi'>) {
  const s = await getState(), p = await searchParams
  const urgent = p.darurat === '1'
  const price = Math.min(Math.max(0, Math.floor(Number(p.harga)) || 0), 1e12)
  return (
    <>
      <PageHeader title={urgent ? 'Cek kondisi darurat' : 'Simulasi sebelum beli'} under={urgent ? 'Kalau ada biaya mendadak, uangmu masih cukup?' : 'Cek efeknya dulu. Tidak ada yang dicatat.'} />
      <Simulator key={String(urgent)} input={s.input} usage={s.usage.map(({ slug, spent, limit }) => ({ slug, spent, limit }))} nextIncomeAmount={s.next.amount} initialPrice={price} urgent={urgent} />
    </>
  )
}
