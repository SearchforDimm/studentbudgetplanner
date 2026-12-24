'use client'

import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { useState } from 'react'
import type { Day } from '@/lib/date'
import { buttonClass } from './button-class'
import { Button, Sheet } from './ui'

/** Dua tombol di bawah laporan versi HP. */
export const ExportButtons = ({ from, to }: { from: Day; to: Day }) => (
  <div className="grid grid-cols-2 gap-3 lg:hidden print:hidden">
    <Button onClick={() => window.print()}><Download size={18} aria-hidden />Ekspor PDF</Button>
    <a href={`/ekspor?dari=${from}&sampai=${to}`} download className={buttonClass('outline')}>Ekspor CSV</a>
  </div>
)

export function ExportMenu({ from, to, label }: { from: Day; to: Day; label: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}><Download size={18} aria-hidden />Ekspor laporan</Button>
      {open && (
        <Sheet title="Ekspor laporan" onClose={() => setOpen(false)}>
          <p className="mb-5 text-muted">{label}</p>
          <div className="grid gap-3">
            {/* Tunggu sheet tertutup supaya tidak ikut tercetak. */}
            <Button onClick={() => { setOpen(false); setTimeout(() => window.print(), 300) }}><Printer size={18} aria-hidden />Simpan sebagai PDF</Button>
            <a href={`/ekspor?dari=${from}&sampai=${to}`} download className={buttonClass('outline')}><FileSpreadsheet size={18} aria-hidden />Unduh transaksi (CSV)</a>
          </div>
        </Sheet>
      )}
    </>
  )
}
