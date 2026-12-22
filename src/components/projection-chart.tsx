'use client'

import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtDay, fmtShort, type Day } from '@/lib/date'
import { rupiah, rupiahShort } from '@/lib/format'

type Point = { day: Day; pattern: number; limit: number }

export function ProjectionChart({ data, runOut, showPattern, avg, dailyLimit }: { data: Point[]; runOut: Day | null; showPattern: boolean; avg: number; dailyLimit: number }) {
  const min = Math.min(0, ...(showPattern ? data.map((d) => d.pattern) : [])), start = data[0], end = data[data.length - 1]
  const ticks = [...new Set([start.day, data[Math.floor(data.length / 3)].day, data[Math.floor((data.length * 2) / 3)].day, end.day])]
  return (
    <figure>
      <p className="text-[13px] font-semibold">{rupiahShort(start.limit)} hari ini</p>
      <div className="h-44" role="img" aria-label={`Proyeksi uang bebas dari ${rupiah(start.limit)} hari ini. ${runOut ? `Dengan pola sekarang habis sekitar ${fmtDay(runOut)} dan menjadi ${rupiah(end.pattern)} pada ${fmtDay(end.day)}.` : `Cukup sampai ${fmtDay(end.day)}.`}`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 318, height: 176 }}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} horizontal={false} />
            <XAxis dataKey="day" ticks={ticks} tickFormatter={fmtDay} tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12, fill: '#5f665d' }} padding={{ left: 14, right: 14 }} />
            <YAxis hide domain={[min, 'dataMax']} />
            {min < 0 && <ReferenceArea y1={min} y2={0} fill="#f6e3dc" fillOpacity={1} />}
            <ReferenceLine y={0} stroke="#cfc9bb" label={{ value: 'Rp0', position: 'insideTopLeft', fontSize: 12, fill: '#5f665d' }} />
            <Tooltip cursor={{ stroke: '#b9c2b8' }} content={({ active, payload }) => {
              const p = payload?.[0]?.payload as Point | undefined
              return active && p ? (
                <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[12px] shadow-md">
                  <p className="mb-1 text-muted">{fmtShort(p.day)}</p>
                  {showPattern && <p><b>{rupiah(p.pattern)}</b> pola sekarang</p>}
                  <p><b>{rupiah(p.limit)}</b> sesuai batas</p>
                </div>
              ) : null
            }} />
            <Line dataKey="limit" stroke="#2f5241" strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
            {showPattern && <Line dataKey="pattern" stroke="#b5553b" strokeWidth={2} dot={false} isAnimationActive={false} />}
            <ReferenceDot x={start.day} y={start.limit} r={4} fill="#1f2a24" stroke="#fdfcf8" strokeWidth={2} />
            {runOut && showPattern && <ReferenceDot x={runOut} y={data.find((d) => d.day === runOut)?.pattern ?? 0} r={4} fill="#b5553b" stroke="#fdfcf8" strokeWidth={2} />}
            {runOut && showPattern && <ReferenceDot x={end.day} y={end.pattern} r={4} fill="#b5553b" stroke="#fdfcf8" strokeWidth={2} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 space-y-1 text-[13px] text-muted">
        {showPattern && <p className="flex items-center gap-2"><span className="h-0.5 w-5 shrink-0 bg-danger" aria-hidden />Pola sekarang ±{rupiah(avg)}/hari{runOut ? `, habis ~${fmtDay(runOut)} (${rupiahShort(end.pattern)})` : ''}</p>}
        <p className="flex items-center gap-2"><span className="w-5 shrink-0 border-t-2 border-dashed border-primary" aria-hidden />Sesuai batas {rupiah(dailyLimit)}/hari, cukup sampai {fmtDay(end.day)}</p>
      </figcaption>
    </figure>
  )
}
