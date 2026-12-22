'use client'

import { Bar, BarChart, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtDay, fmtShort, type Day } from '@/lib/date'
import { rupiah, rupiahShort } from '@/lib/format'

export function DailyVsLimitChart({ data, limit, limitName }: { data: { day: Day; spent: number }[]; limit: number; limitName: string }) {
  const max = Math.max(limit, ...data.map((d) => d.spent), 1)
  const unit = 10 ** Math.floor(Math.log10(max / 3))
  const step = [1, 2, 5, 10].map((k) => k * unit).find((k) => k * 4 >= max)!
  const ticks = Array.from({ length: Math.ceil(max / step) + 1 }, (_, i) => i * step)
  return (
    <figure>
      <div className="h-48" role="img" aria-label={`Grafik belanja per hari dibanding ${limitName.toLowerCase()} ${rupiah(limit)}. Angka lengkapnya ada di tabel di bawah.`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 318, height: 192 }}>
          <BarChart data={data} margin={{ top: 8, right: 0, bottom: 0, left: 0 }} barCategoryGap={2} accessibilityLayer={false}>
            <XAxis dataKey="day" tickFormatter={fmtDay} tickLine={false} axisLine={{ stroke: '#cfc9bb' }} tick={{ fontSize: 12, fill: '#5f665d' }} minTickGap={28} />
            <YAxis width={60} tickFormatter={(v: number) => rupiahShort(v)} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5f665d' }} ticks={ticks} domain={[0, ticks[ticks.length - 1]]} />
            <Tooltip cursor={{ fill: '#edf1eb' }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as { day: Day; spent: number } | undefined
              return active && p ? <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[12px] shadow-md"><p className="text-muted">{fmtShort(p.day)}</p><p><b>{rupiah(p.spent)}</b></p><p>{limitName} {rupiah(limit)}</p></div> : null
            }} />
            <Bar dataKey="spent" maxBarSize={24} radius={[4, 4, 0, 0]} isAnimationActive={false}>{data.map((d) => <Cell key={d.day} fill={d.spent > limit ? '#b5553b' : '#2f5241'} />)}</Bar>
            <ReferenceLine y={limit} stroke="#5f665d" strokeWidth={1.5} strokeDasharray="6 4" />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-primary" aria-hidden />Dalam batas</span>
        <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-danger" aria-hidden />Lewat batas</span>
        <span className="flex items-center gap-1.5"><span className="w-4 border-t-2 border-dashed border-muted" aria-hidden />{limitName} {rupiah(limit)}</span>
      </figcaption>
      <details className="mt-3"><summary className="flex min-h-11 cursor-pointer items-center text-[13px] font-semibold text-primary">Lihat sebagai tabel</summary>
        <table className="w-full text-[13px]"><thead><tr className="text-left text-muted"><th className="py-1 font-medium">Hari</th><th className="py-1 text-right font-medium">Belanja</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.day} className="border-t border-line"><td className="py-1.5">{fmtShort(d.day)}</td><td className="py-1.5 text-right tabular-nums">{rupiah(d.spent)}{d.spent > limit && <span className="text-danger-ink"> (lewat)</span>}</td></tr>)}</tbody></table>
      </details>
    </figure>
  )
}
