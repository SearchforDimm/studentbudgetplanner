'use client'

import { CalendarDays, ChartNoAxesColumn, House, Plus, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCatat } from './catat'
import { cx } from './ui'

function Item({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const path = usePathname()
  const on = href === '/' ? path === '/' || path === '/riwayat' : path.startsWith(href)
  return (
    <Link href={href} aria-current={path === href ? 'page' : undefined} className={cx('flex flex-col items-center gap-1 text-[12px]', on ? 'font-bold text-primary' : 'font-medium text-muted')}>
      <span className={cx('grid h-8 w-14 place-items-center rounded-full', on && 'bg-soft')}><Icon size={20} aria-hidden /></span>{label}
    </Link>
  )
}

export function NavBar() {
  const open = useCatat()
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 mx-auto grid w-full max-w-[480px] grid-cols-5 border-t border-line bg-surface px-1 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
      <Item href="/" icon={House} label="Beranda" />
      <Item href="/rencana" icon={CalendarDays} label="Rencana" />
      <button type="button" onClick={() => open()} className="relative flex flex-col items-center justify-end text-[12px] font-bold text-primary">
        <span className="absolute -top-8 grid size-14 place-items-center rounded-full bg-primary text-surface shadow-lg shadow-primary/30"><Plus size={24} aria-hidden /></span>Catat
      </button>
      <Item href="/simulasi" icon={SlidersHorizontal} label="Simulasi" />
      <Item href="/laporan" icon={ChartNoAxesColumn} label="Laporan" />
    </nav>
  )
}
