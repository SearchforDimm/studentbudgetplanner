import { fmtDay, fmtMid } from '@/lib/date'
import { rupiah } from '@/lib/format'
import type { Runway } from '@/lib/runway/runway'
import { Badge } from './bits'

export function SegmentBar({ total, filled }: { total: number; filled: number }) {
  // shortcut: di atas 31 hari segmen diringkas supaya tetap terlihat di layar 360px.
  const n = Math.min(total, 31), f = Math.round((filled / total) * n)
  return (
    <div className="flex gap-1" aria-hidden>
      {Array.from({ length: n }, (_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < f ? 'bg-mint' : 'bg-danger-light'}`} />)}
    </div>
  )
}

export function runwayMessage(r: Runway) {
  const income = fmtMid(r.nextIncomeDate)
  if (r.freeAtStart <= 0) return `Uangmu sekarang sudah terpakai untuk kebutuhan wajib. Tahan dulu belanja lain sampai uang masuk ${income}.`
  if (r.status === 'aman') return `Kalau belanja ${rupiah(r.safeDailyLimit)}/hari, uangmu cukup sampai uang masuk ${income}.`
  return `Dengan pola belanja sekarang (±${rupiah(r.avgDailySpend)}/hari), uangmu habis sekitar ${fmtMid(r.runOutDate!)}, ${r.daysToIncome - r.runwayDays} hari sebelum uang masuk ${income}.`
}

export function RunwayCard({ runway: r, balance }: { runway: Runway; balance: number }) {
  return (
    <section aria-label="Daya tahan uang" className="rounded-card bg-primary p-5 text-surface">
      <div className="flex items-center justify-between"><p className="text-[13px]">Daya tahan uangmu</p>
        <Badge tone={r.status === 'aman' ? 'ok' : 'over'}>{r.status === 'aman' ? 'Aman' : `Kurang ${rupiah(r.shortfall)}`}</Badge></div>
      <p className="mt-3 flex items-baseline gap-3"><span className="text-[72px] leading-none font-extrabold tracking-tighter">{r.runwayDays}</span><span className="text-[20px] font-bold">dari {r.daysToIncome} hari</span></p>
      <p className="mt-3 mb-4 text-[14px] leading-[1.6] text-[#dde6df]">{runwayMessage(r)}</p>
      <SegmentBar total={r.daysToIncome} filled={r.runwayDays} />
      <div className="mt-1.5 flex justify-between text-[12px] text-[#dde6df]"><span>Hari ini</span><span>Uang masuk {fmtDay(r.nextIncomeDate)}</span></div>
      <dl className="mt-4 flex justify-between gap-2 border-t border-white/15 pt-4">
        {([['Saldo', balance], ['Wajib tersisa', -r.reserved], ['Uang bebas', r.freeMoney]] as const).map(([k, v]) => (
          <div key={k}><dt className="text-[12px] text-[#dde6df]">{k}</dt><dd className="text-[14px] font-bold min-[380px]:text-[15px]">{rupiah(v)}</dd></div>
        ))}
      </dl>
    </section>
  )
}
