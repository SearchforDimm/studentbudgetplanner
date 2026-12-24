import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { cx } from '@/components/bits'
import { Simulator } from '@/components/simulator'
import { StressTest } from '@/components/stress-test'
import { requireUser } from '@/lib/auth'
import { getState, loadGoals, loadWishes, type State } from '@/lib/data'
import { addDays } from '@/lib/date'
import { asUser } from '@/lib/db'
import { expandObligations } from '@/lib/runway/runway'
import { bufferFor } from '@/lib/runway/savings'
import { stressTest } from '@/lib/runway/simulate'

export const metadata: Metadata = { title: 'Simulasi' }
const LATE = 3

export default async function Page({ searchParams }: PageProps<'/simulasi'>) {
  const s = await getState(), p = await searchParams, user = await requireUser()
  const stress = p.mode === 'darurat'
  const price = Math.min(Math.max(0, Math.floor(Number(p.harga)) || 0), 1e12)
  const { wishes, goals } = await asUser(user.id, async (q) => ({ wishes: await loadWishes(q), goals: await loadGoals(q) }))
  const daily = stressTest(s.input, { late: 0, cost: 0 }).limit
  return (
    <>
      <header>
        <Link href="/" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary lg:hidden"><ChevronLeft size={18} aria-hidden />Beranda</Link>
        <h1 className="text-[22px] font-extrabold lg:text-[30px] lg:leading-tight">{stress ? 'Kalau ada kejadian darurat, aman nggak?' : 'Kalau aku beli ini, gimana?'}</h1>
        <p className="mt-1 text-muted lg:text-[15px]">{stress ? 'Nyalakan skenarionya. Hasilnya langsung dihitung ulang dari uang bebasmu.' : 'Coba dulu sebelum bayar. Lihat efeknya ke uang bebas dan batas harianmu.'}</p>
      </header>
      <nav aria-label="Jenis simulasi" className="flex gap-1 rounded-btn bg-segment p-1 lg:w-80">
        {([['/simulasi', 'What-If', !stress], ['/simulasi?mode=darurat', 'Stress Test', stress]] as const).map(([href, label, on]) => <Link key={href} href={href} scroll={false} aria-current={on ? 'page' : undefined} className={cx('grid min-h-11 flex-1 place-items-center rounded-[11px] font-semibold', on ? 'bg-surface text-primary shadow-sm' : 'text-muted')}>{label}</Link>)}
      </nav>
      {stress ? <Stress s={s} saved={goals.find((g) => g.kind === 'emergency')?.saved ?? 0} /> : (
        <Simulator key={`${price}${p.nama ?? ''}`} input={s.input} usage={s.usage.map(({ slug, spent, limit }) => ({ slug, spent, limit }))} next={{ amount: s.next.amount, recurrenceDay: s.next.recurrenceDay }}
          initial={{ price, name: typeof p.nama === 'string' ? p.nama.slice(0, 80) : '' }} wishes={wishes} stressDaily={daily} />
      )}
    </>
  )
}

function Stress({ s, saved }: { s: State; saved: number }) {
  const week = s.spend.filter((x) => x.day > addDays(s.today, -7)), perDay = (slugs: string[]) => week.reduce((a, x) => a + (slugs.includes(x.category) ? x.spent : 0), 0) / 7
  const daily = s.runway.safeDailyLimit
  // Biaya wajib yang jatuh di hari-hari tambahan ikut harus ditanggung.
  const lateCost = expandObligations(s.obligations, addDays(s.next.nextDate, LATE)).reduce((a, o) => a + o.amount, 0) - s.runway.reserved
  return (
    <StressTest input={s.input} late={LATE} lateCost={lateCost} foodCost={Math.round(((perDay(['makan']) || daily) * 7 * 0.2) / 1000) * 1000}
      flexible={s.usage.filter((u) => (u.slug === 'jajan' || u.slug === 'pribadi') && u.limit > u.spent).map((u) => ({ slug: u.slug, left: u.limit - u.spent }))}
      fixed={[...new Set(s.upcoming.map((o) => o.name))]} buffer={bufferFor(perDay(['makan', 'transport']) || daily)} saved={saved} />
  )
}
