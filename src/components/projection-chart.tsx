'use client'

import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { fmtDay, fmtShort, type Day } from '@/lib/date'
import { rupiah, rupiahShort } from '@/lib/format'
import { useWide } from './use-wide'

type Point = { day: Day; pattern: number; limit: number }

export function ProjectionChart({ data, runOut, showPattern, avg, dailyLimit, agenda }: { data: Point[]; runOut: Day | null; showPattern: boolean; avg: number; dailyLimit: number; agenda: Day[] }) {
  const min = Math.min(0, ...(showPattern ? data.map((d) => d.pattern) : [])), start = data[0], end = data[data.length - 1]
  const wide = useWide(), parts = wide ? Math.min(6, data.length - 1) : 3
  const ticks = [...new Set(Array.from({ length: parts + 1 }, (_, i) => data[Math.min(data.length - 1, Math.floor((data.length * i) / parts))].day))]
  // Desktop: sumbu nominal dan titik agenda di bawah garis nol.
  const top = Math.max(...data.map((d) => d.limit)), unit = 10 ** Math.floor(Math.log10(top)), step = [0.2, 0.5, 1, 2, 5].map((k) => k * unit).find((k) => top / k <= 3)!
  const floor = min - (wide && agenda.length ? (top - min) * 0.1 : 0)
  const yTicks = [...(min < -step / 3 ? [min] : []), ...Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step)]
  return (
    <figure>
      <p className="text-[13px] font-semibold">{rupiahShort(start.limit)} hari ini</p>
      <div className="h-44 xl:h-64" role="img" aria-label={`Proyeksi uang bebas dari ${rupiah(start.limit)} hari ini. ${runOut ? `Dengan pola sekarang habis sekitar ${fmtDay(runOut)} dan menjadi ${rupiah(end.pattern)} pada ${fmtDay(end.day)}.` : `Cukup sampai ${fmtDay(end.day)}.`}`}>
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 318, height: 176 }}>
          <LineChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 8 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} horizontal={wide} stroke="#e8e3d8" />
            <XAxis dataKey="day" ticks={ticks} tickFormatter={fmtDay} tickLine={false} axisLine={false} interval={0} tick={{ fontSize: 12, fill: '#5f665d' }} padding={{ left: 14, right: 14 }} />
            <YAxis hide={!wide} width={76} domain={[floor, 'dataMax']} ticks={yTicks} tickFormatter={(v: number) => rupiahShort(v)} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#5f665d' }} />
            {min < 0 && <ReferenceArea y1={min} y2={0} fill="#f6e3dc" fillOpacity={1} />}
            <ReferenceLine y={0} stroke="#cfc9bb" label={wide ? undefined : { value: 'Rp0', position: 'insideTopLeft', fontSize: 12, fill: '#5f665d' }} />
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
            {runOut && showPattern && <ReferenceDot x={runOut} y={data.find((d) => d.day === runOut)?.pattern ?? 0} r={4} fill="#b5553b" stroke="#fdfcf8" strokeWidth={2} label={wide ? { value: `habis ~${fmtDay(runOut)}`, position: 'bottom', offset: 10, dx: -42, fontSize: 13, fontWeight: 700, fill: '#8f3a22' } : undefined} />}
            {wide && agenda.filter((d) => d <= end.day).map((d) => <ReferenceDot key={d} x={d} y={floor + (min - floor) * 0.35} r={4} fill="#c9953b" stroke="none" />)}
            {runOut && showPattern && <ReferenceDot x={end.day} y={end.pattern} r={4} fill="#b5553b" stroke="#fdfcf8" strokeWidth={2} />}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <figcaption className="mt-2 space-y-1 text-[13px] text-muted xl:flex xl:flex-wrap xl:gap-x-5 xl:gap-y-1 xl:space-y-0">
        {showPattern && <p className="flex items-center gap-2"><span className="h-0.5 w-5 shrink-0 bg-danger" aria-hidden />Pola sekarang ±{rupiah(avg)}/hari{runOut ? `, habis ~${fmtDay(runOut)} (${rupiahShort(end.pattern)})` : ''}</p>}
        <p className="flex items-center gap-2"><span className="w-5 shrink-0 border-t-2 border-dashed border-primary" aria-hidden />Sesuai batas {rupiah(dailyLimit)}/hari, cukup sampai {fmtDay(end.day)}</p>
        {agenda.length > 0 && <p className="hidden items-center gap-2 xl:flex"><span className="mx-1.5 size-2 shrink-0 rounded-full bg-amber" aria-hidden />Agenda biaya</p>}
      </figcaption>
    </figure>
  )
}
