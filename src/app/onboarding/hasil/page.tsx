import { CircleCheck, Info } from 'lucide-react'
import { redirect } from 'next/navigation'
import { FinishButtons } from '@/components/onboarding'
import { Card, CardTitle } from '@/components/bits'
import { requireUser } from '@/lib/auth'
import { today } from '@/lib/clock'
import { loadState } from '@/lib/data'
import { fmtMid } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'

export default async function Page() {
  const user = await requireUser()
  const s = await asUser(user.id, (q) => loadState(q, today(), true))
  if (!s) redirect('/onboarding/saldo')
  const r = s.runway
  const names = [...new Set(s.upcoming.map((u) => u.name))].join(', ')
  return (
    <main className="flex min-h-dvh flex-col gap-4 px-4 pt-6 pb-6">
      <p className="flex items-center gap-2 font-semibold text-primary"><CircleCheck size={20} aria-hidden />Data tersimpan</p>
      <section className="rounded-card bg-primary p-6 text-surface">
        <h1 className="text-[15px] font-medium tracking-normal">Uangmu kuat</h1>
        <p className="mt-2 flex items-baseline gap-3"><span className="text-[76px] leading-none font-extrabold tracking-tighter">{r.runwayDays}</span><span className="text-[20px] font-bold">hari</span></p>
        <p className="mt-3 text-[15px] text-[#dde6df]">{r.freeAtStart > 0
          ? `kalau belanja maksimal ${rupiah(r.safeDailyLimit)}/hari sampai uang masuk ${fmtMid(r.nextIncomeDate)}.`
          : `Kebutuhan wajibmu lebih besar ${rupiah(-r.freeAtStart)} dari saldo sekarang. Cek lagi mana yang bisa ditunda.`}</p>
      </section>
      <Card>
        <CardTitle className="mb-2">Cara kami menghitung</CardTitle>
        <dl className="divide-y divide-line">
          <Line k="Saldo sekarang" v={rupiah(s.balance)} />
          <Line k="Kebutuhan wajib" sub={names || 'Belum ada'} v={rupiah(-r.reserved)} />
          <Line k="Uang bebas" v={rupiah(r.freeMoney)} bold />
          <Line k={`Dibagi ${r.daysToIncome} hari`} v={`${rupiah(r.safeDailyLimit)}/hari`} accent />
        </dl>
      </Card>
      <p className="flex gap-2.5 rounded-btn bg-hint px-4 py-3 text-[13px] text-muted"><Info size={18} className="shrink-0 text-primary" aria-hidden />Angka ini diperbarui otomatis setiap kamu mencatat pengeluaran atau menambah agenda biaya.</p>
      <FinishButtons userId={user.id} />
    </main>
  )
}
const Line = ({ k, sub, v, bold, accent }: { k: string; sub?: string; v: string; bold?: boolean; accent?: boolean }) => (
  <div className="flex items-center justify-between gap-4 py-3"><dt className={bold ? 'font-bold' : 'font-medium'}>{k}{sub && <span className="block text-[12px] font-normal text-muted">{sub}</span>}</dt><dd className={`shrink-0 font-bold ${accent ? 'text-primary' : ''}`}>{v}</dd></div>
)
