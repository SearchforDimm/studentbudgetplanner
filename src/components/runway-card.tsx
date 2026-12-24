import { fmtDay, fmtMid } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { Runway } from '@/lib/runway/runway'
import { Badge } from './bits'

export function SegmentBar({ total, filled, small, color = 'bg-mint' }: { total: number; filled: number; small?: boolean; color?: string }) {
  // shortcut: di atas 31 hari segmen diringkas supaya tetap terlihat di layar 360px.
  const n = Math.min(total, 31), f = Math.round((filled / total) * n)
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: n }, (_, i) => <span key={i} className={`${small ? 'h-1.5' : 'h-2'} flex-1 rounded-full ${i < f ? color : 'bg-danger-light'}`} />)}
    </div>
  )
}

function message(r: Runway) {
  const income = fmtMid(r.nextIncomeDate)
  if (r.freeAtStart <= 0) return `Uangmu sekarang sudah terpakai untuk kebutuhan wajib. Tahan dulu belanja lain sampai uang masuk ${income}.`
  if (r.status === 'aman') return `Kalau belanja ${rupiah(r.safeDailyLimit)}/hari, uangmu cukup sampai uang masuk ${income}.`
  return <>Dengan pola belanja sekarang (±{rupiah(r.avgDailySpend)}/hari), uangmu habis sekitar <b className="text-surface">{fmtMid(r.runOutDate!)}</b>, {r.daysToIncome - r.runwayDays} hari sebelum uang masuk {income}.</>
}

export function RunwayCard({ runway: r, balance, className = '' }: { runway: Runway; balance: number; className?: string }) {
  return (
    <section aria-label="Daya tahan uang" className={`rounded-card bg-primary p-5 text-surface xl:grid xl:grid-cols-[2fr_3fr] xl:gap-8 xl:p-7 ${className}`}>
      <div className="flex flex-wrap items-center justify-between xl:flex-col xl:flex-nowrap xl:items-start xl:justify-start">
        <p className="text-[13px] xl:text-[14px]">Daya tahan uangmu</p>
        <div className="xl:order-last xl:mt-4"><Badge tone={r.status === 'aman' ? 'ok' : 'over'}>{r.status === 'aman' ? 'Aman' : `Kurang ${rupiah(r.shortfall)}`}</Badge></div>
        <p className="mt-3 flex w-full items-baseline gap-3"><span className="text-[72px] leading-none font-extrabold tracking-tighter xl:text-[104px]">{r.runwayDays}</span><span className="text-[20px] font-bold xl:text-[23px]">dari {r.daysToIncome} hari</span></p>
      </div>
      <div className="xl:flex xl:flex-col">
        <p className="mt-3 mb-4 text-[14px] leading-[1.6] text-[#dde6df] xl:mt-0 xl:mb-8 xl:text-[16px]">{message(r)}</p>
        <SegmentBar total={r.daysToIncome} filled={r.runwayDays} />
        <div className="mt-1.5 flex justify-between text-[12px] text-[#dde6df]"><span>Hari ini</span>{r.runOutDate && r.runwayDays > 0 && <span className="hidden xl:inline">Habis ~{fmtDay(r.runOutDate)}</span>}<span>Uang masuk {fmtDay(r.nextIncomeDate)}</span></div>
        <dl className="mt-4 flex justify-between gap-2 border-t border-white/15 pt-4 xl:mt-auto xl:pt-5">
          {([['Saldo', balance], ['Wajib tersisa', -r.reserved], ['Uang bebas', r.freeMoney]] as const).map(([k, v]) => (
            <div key={k}><dt className="text-[12px] text-[#dde6df]">{k}</dt><dd className="text-[14px] font-bold min-[380px]:text-[15px] 2xl:text-[18px]">{rupiah(v)}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  )
}
