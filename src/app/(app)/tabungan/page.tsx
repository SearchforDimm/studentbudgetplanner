import type { Metadata } from 'next'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { Card, CardTitle } from '@/components/bits'
import { BackLink, PageHeader } from '@/components/page-header'
import { AddGoal, EmergencyCard, GoalList, WishList } from '@/components/savings'
import { requireUser } from '@/lib/auth'
import { getState, loadGoals, loadWishes } from '@/lib/data'
import { addDays, fmtDay } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'
import { floorTo } from '@/lib/runway/runway'
import { bufferFor, planSavings, savingsShare } from '@/lib/runway/savings'

export const metadata: Metadata = { title: 'Tabungan & darurat' }

export default async function Page() {
  const s = await getState(), user = await requireUser(), r = s.runway
  const { goals, wishes } = await asUser(user.id, async (q) => ({ goals: await loadGoals(q), wishes: await loadWishes(q) }))
  const share = savingsShare(s.next.amount, s.period.preset)
  const plan = planSavings({ goals, today: s.today, nextIncome: s.next.nextDate, recurrenceDay: s.next.recurrenceDay, share })
  const essentials = s.spend.filter((x) => x.day > addDays(s.today, -7) && (x.category === 'makan' || x.category === 'transport')).reduce((a, x) => a + x.spent, 0) / 7
  // Sisa kalau pola belanja sekarang berlanjut sampai uang masuk.
  const spare = r.status === 'aman' && s.weekAvg !== null ? Math.max(0, floorTo(r.freeAtStart - s.weekAvg * r.daysToIncome, 10_000)) : 0
  const planned = plan.goalsPer + plan.emergencyPer
  return (
    <>
      <PageHeader title="Tabungan & Dana Darurat" under="Disimpan terpisah dari saldo harian, jadi tidak ikut terpakai." back={<BackLink />} actions={<AddGoal today={s.today} />} />
      <div className="grid items-start gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-2">
        <div className="space-y-4 lg:space-y-5">
          <EmergencyCard plan={plan} buffer={bufferFor(essentials || r.safeDailyLimit)} free={r.freeMoney} today={s.today} income={s.next.nextDate} />
          <Card>
            <CardTitle className="mb-1">Bisa ditabung</CardTitle>
            <dl>
              <Money label={<>Periode ini<span className="lg:hidden"> (sampai {fmtDay(s.period.endDate)})</span></>} value={rupiah(spare)} color={spare ? 'max-lg:text-primary' : 'max-lg:text-danger-ink'}>{r.status === 'kurang' ? `Uangmu masih kurang ${rupiah(r.shortfall)} dengan pola belanja sekarang.` : spare ? `Perkiraan sisa saat uang masuk ${fmtDay(s.next.nextDate)}.` : 'Belum ada sisa yang bisa dipastikan.'}</Money>
              <Money label={`Rencana dari uang masuk ${fmtDay(s.next.nextDate)}`} value={rupiah(planned)} color="max-lg:text-primary">{planned ? `Tabungan ${rupiah(plan.goalsPer)} + dana darurat ${rupiah(plan.emergencyPer)}` : 'Tambahkan target supaya bisa dihitung.'}</Money>
            </dl>
            <p className={`text-[13px] ${planned > share ? 'text-amber-ink' : 'text-muted'}`}>{planned > share ? `Lebih besar dari jatah tabungan ${rupiah(share)}` : `Jatah tabungan ${rupiah(share)}`} di Kalkulator pembagian. Pemindahannya tidak otomatis.</p>
            <Link href="/rencana" className="mt-1 inline-flex min-h-11 items-center text-[13px] font-semibold text-primary">Ubah pembagian anggaran</Link>
          </Card>
        </div>
        <div className="space-y-4 lg:space-y-5"><GoalList plan={plan} free={r.freeMoney} today={s.today} /><WishList wishes={wishes} /></div>
      </div>
    </>
  )
}
/** Di HP angkanya di bawah label; di desktop di kanan. */
const Money = ({ label, value, color, children }: { label: ReactNode; value: string; color: string; children: ReactNode }) => (
  <div className="grid gap-x-4 border-t border-line py-3 first:border-t-0 lg:grid-cols-[1fr_auto]"><dt className="max-lg:text-[13px] lg:font-bold">{label}</dt><dd className={`text-[24px] leading-snug font-extrabold tracking-tight lg:row-span-2 lg:text-[18px] ${color}`}>{value}</dd><dd className="text-[13px] text-muted">{children}</dd></div>
)
