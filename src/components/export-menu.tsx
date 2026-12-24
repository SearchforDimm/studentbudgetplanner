'use client'

import { Download, FileSpreadsheet, Printer } from 'lucide-react'
import { useState } from 'react'
import type { Day } from '@/lib/date'
import { buttonClass } from './button-class'
import { Button, Sheet } from './ui'

export function ExportMenu({ from, to, label, className }: { from: Day; to: Day; label: string; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button className={className} onClick={() => setOpen(true)}><Download size={18} aria-hidden />Ekspor laporan</Button>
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
