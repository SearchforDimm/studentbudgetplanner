import { CircleCheck, Info } from 'lucide-react'
import { redirect } from 'next/navigation'
import { FinishButtons } from '@/components/onboarding'
import { Card, CardTitle } from '@/components/bits'
import { SegmentBar } from '@/components/runway-card'
import { SetupPanel } from '@/components/setup-panel'
import { requireUser } from '@/lib/auth'
import { today } from '@/lib/clock'
import { loadState } from '@/lib/data'
import { fmtDay, fmtMid, fmtShort } from '@/lib/date'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'

export default async function Page() {
  const user = await requireUser()
  const s = await asUser(user.id, (q) => loadState(q, today(), true))
  if (!s) redirect('/onboarding/saldo')
  const r = s.runway
  const names = [...new Set(s.upcoming.map((u) => u.name))].join(', ')
  const eventIds = new Set(s.obligations.filter((o) => o.eventId).map((o) => o.id))
  const academic = s.upcoming.filter((u) => eventIds.has(u.id)).reduce((a, u) => a + u.amount, 0), needs = s.obligations.length - eventIds.size
  const subs = [rupiah(s.balance), `${rupiah(s.next.amount)} · ${fmtShort(s.next.nextDate)}`, needs ? `${rupiah(r.reserved - academic)} · ${needs} kebutuhan` : 'Tidak ada', s.events.length ? `${rupiah(academic)} · ${s.events.map((e) => e.name).join(', ')}` : 'Tidak ada']
  return (
    <main data-wide className="lg:grid lg:min-h-dvh lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[380px_minmax(0,1fr)]">
      <SetupPanel title="Semua langkah selesai" text="Data ini bisa diubah kapan saja dari Akun dan Rencana." at={4} subs={subs} />
      <div className="flex min-h-dvh flex-col gap-4 px-4 pt-6 pb-6 lg:min-h-0 lg:max-w-[1048px] lg:gap-6 lg:px-10 lg:pt-10 xl:px-16">
      <div>
        <h1 className="sr-only text-[32px] leading-tight font-extrabold lg:not-sr-only lg:mb-1.5">Ini daya tahan uangmu, {s.name}</h1>
        <p className="flex items-center gap-2 font-semibold text-primary lg:block lg:text-[16px]"><CircleCheck size={20} className="lg:hidden" aria-hidden />Data tersimpan<span className="hidden font-normal text-muted lg:inline">. Angkanya diperbarui otomatis setiap kamu mencatat pengeluaran atau menambah agenda biaya.</span></p>
      </div>
      <div className="grid gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-2">
      <section className="rounded-card bg-primary p-6 text-surface lg:flex lg:flex-col lg:p-7">
        <h2 className="text-[15px] font-medium tracking-normal">Uangmu kuat</h2>
        <p className="mt-2 flex items-baseline gap-3"><span className="text-[76px] leading-none font-extrabold tracking-tighter lg:text-[96px]">{r.runwayDays}</span><span className="text-[20px] font-bold">hari</span></p>
        <p className="mt-3 text-[15px] text-[#dde6df]">{r.freeAtStart > 0
          ? <>kalau belanja maksimal <b className="text-surface">{rupiah(r.safeDailyLimit)}/hari</b> sampai uang masuk {fmtMid(r.nextIncomeDate)}.</>
          : `Kebutuhan wajibmu lebih besar ${rupiah(-r.freeAtStart)} dari saldo sekarang. Cek lagi mana yang bisa ditunda.`}</p>
        <div className="mt-auto hidden pt-5 lg:block"><SegmentBar total={r.daysToIncome} filled={r.runwayDays} /></div>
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
      </div>
      <p className="flex gap-2.5 rounded-btn bg-hint px-4 py-3 text-[13px] text-muted lg:hidden"><Info size={18} className="shrink-0 text-primary" aria-hidden />Angka ini diperbarui otomatis setiap kamu mencatat pengeluaran atau menambah agenda biaya.</p>
      <FinishButtons userId={user.id} agenda={r.reserved ? `${rupiah(r.reserved)} sudah disisihkan sampai ${fmtDay(r.nextIncomeDate)}.` : 'Belum ada biaya wajib yang disisihkan.'} />
      </div>
    </main>
  )
}
const Line = ({ k, sub, v, bold, accent }: { k: string; sub?: string; v: string; bold?: boolean; accent?: boolean }) => (
  <div className="flex items-center justify-between gap-4 py-3"><dt className={bold ? 'font-bold' : 'font-medium'}>{k}{sub && <span className="block text-[12px] font-normal text-muted">{sub}</span>}</dt><dd className={`shrink-0 font-bold ${accent ? 'text-primary' : ''}`}>{v}</dd></div>
)
