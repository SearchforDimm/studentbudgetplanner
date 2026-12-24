'use client'

import { CalendarDays, ChartNoAxesColumn, CircleHelp, House, List, Plus, SlidersHorizontal, Target, Wallet, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { Profile } from '@/lib/data'
import { fmtShort, type Day } from '@/lib/date'
import { useCatat } from './catat'
import { SegmentBar } from './runway-card'
import { Avatar, cx } from './ui'

const useOn = (href: string) => { const path = usePathname(); return href === '/' ? path === '/' : path.startsWith(href) }

function Item({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const path = usePathname(), on = useOn(href) || (href === '/' && path === '/riwayat')
  return (
    <Link href={href} aria-current={path === href ? 'page' : undefined} className={cx('flex flex-col items-center gap-1 text-[12px]', on ? 'font-bold text-primary' : 'font-medium text-muted')}>
      <span className={cx('grid h-8 w-14 place-items-center rounded-full', on && 'bg-soft')}><Icon size={20} aria-hidden /></span>{label}
    </Link>
  )
}

export function NavBar() {
  const open = useCatat()
  return (
    <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-30 mx-auto grid w-full max-w-[480px] grid-cols-5 border-t border-line bg-surface px-1 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden print:hidden">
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

const LINKS = [
  ['/', House, 'Beranda'], ['/riwayat', List, 'Riwayat transaksi'], ['/rencana', CalendarDays, 'Rencana'], ['/simulasi', SlidersHorizontal, 'Simulasi'],
  ['/laporan', ChartNoAxesColumn, 'Laporan'], ['/tabungan', Target, 'Tabungan & darurat'], ['/bantuan', CircleHelp, 'Bantuan'],
] as const

function SideItem({ href, icon: Icon, label }: { href: string; icon: LucideIcon; label: string }) {
  const on = useOn(href)
  return <Link href={href} aria-current={on ? 'page' : undefined} className={cx('flex min-h-11 items-center gap-3 rounded-btn px-3 transition-colors', on ? 'bg-soft font-bold text-primary' : 'font-medium text-muted hover:bg-hint')}><Icon size={18} aria-hidden />{label}</Link>
}

export function Sidebar({ profile, days, total, income }: { profile: Profile; days: number; total: number; income: Day }) {
  const on = useOn('/profil')
  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-surface p-4 pt-6 lg:flex print:hidden">
      <Link href="/" className="mb-5 flex items-center gap-3 px-2">
        <span className="grid size-10 place-items-center rounded-xl bg-primary text-surface"><Wallet size={18} aria-hidden /></span>
        <span className="leading-tight"><b className="block">Student Budget</b><span className="text-[12px] text-muted">Planner</span></span>
      </Link>
      <nav aria-label="Menu samping" className="grid gap-1">{LINKS.map(([href, icon, label]) => <SideItem key={href} href={href} icon={icon} label={label} />)}</nav>
      <section aria-label="Ringkasan daya tahan" className="my-6 rounded-[18px] bg-primary p-4 text-surface">
        <p className="text-[12px]">Daya tahan uangmu</p>
        <p className="mt-1 mb-2 text-[20px] font-extrabold tracking-tight">{days} dari {total} hari</p>
        <SegmentBar total={total} filled={days} small />
        <p className="mt-2 text-[12px] text-[#dde6df]">Uang masuk {fmtShort(income)}</p>
      </section>
      <div className="mt-auto border-t border-line pt-3">
        <Link href="/profil" aria-current={on ? 'page' : undefined} className={cx('flex items-center gap-3 rounded-btn p-2', on ? 'bg-soft' : 'hover:bg-hint')}>
          <Avatar name={profile.name} src={profile.avatar} dark={on} />
          <span className="min-w-0 leading-tight"><b className="block truncate"><span className="sr-only">Akun </span>{profile.name}</b><span className="block truncate text-[12px] text-muted">{[profile.study, profile.campus].filter(Boolean).join(' · ') || 'Akun'}</span></span>
        </Link>
      </div>
    </aside>
  )
}
