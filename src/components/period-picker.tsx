'use client'

import { useRouter } from 'next/navigation'
import { Select } from './ui'

export function PeriodPicker({ value, periods }: { value: string; periods: { id: string; label: string }[] }) {
  const router = useRouter()
  return (
    <label className="block"><span className="sr-only">Pilih periode</span>
      <Select value={value} onChange={(e) => router.replace(`/laporan?periode=${e.target.value}`, { scroll: false })}>{periods.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}</Select>
    </label>
  )
}
