import { Bell, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { now } from '@/lib/clock'
import type { State, Wish } from '@/lib/data'
import { addDays, fmtDay, jakartaTime, weekday } from '@/lib/date'
import { rupiah } from '@/lib/format'
import { Card } from './bits'
import { buttonClass } from './button-class'
import { CatatButton } from './catat'
import { DropWish } from './savings'

/** Pengingat di dalam app; muncul saat Beranda dibuka. */
export function Reminders({ s, wishes }: { s: State; wishes: Wish[] }) {
  const hour = Number(jakartaTime(now()).slice(0, 2)), tomorrow = addDays(s.today, 1)
  const soon = s.alerts.agenda ? s.upcoming.filter((o) => o.due === tomorrow) : []
  const nextWeek = s.upcoming.filter((o) => o.due > s.today && o.due <= addDays(s.today, 7)).reduce((a, o) => a + o.amount, 0)
  const items: { key: string; icon?: typeof Bell; text: ReactNode; action?: ReactNode }[] = [
    ...wishes.filter((w) => w.remindOn && w.remindOn <= s.today).map((w) => ({ key: w.id, icon: ShoppingBag, text: <><b>{w.name}</b> {rupiah(w.amount)}. Masih mau beli?</>,
      action: <><Link href={`/simulasi?harga=${w.amount}&nama=${encodeURIComponent(w.name)}`} className={buttonClass('soft', 'min-h-11! text-[13px]!')}>Simulasikan</Link><DropWish wish={w} /></> })),
    ...(soon.length ? [{ key: 'agenda', text: <>Besok jatuh tempo: <b>{soon.map((o) => o.name).join(', ')}</b> ({rupiah(soon.reduce((a, o) => a + o.amount, 0))}).</>, action: <Link href="/rencana?tab=agenda#agenda" className={buttonClass('soft', 'min-h-11! text-[13px]!')}>Lihat agenda</Link> }] : []),
    ...(s.alerts.daily && s.hasTransactions && hour >= 20 && !s.todayTx.length ? [{ key: 'daily', text: 'Belum ada catatan hari ini. Ada yang lupa dicatat?', action: <CatatButton variant="soft" className="min-h-11! text-[13px]!">Catat sekarang</CatatButton> }] : []),
    ...(s.alerts.weekly && weekday(s.today) === 0 && hour >= 18 ? [{ key: 'weekly', text: <>Ringkasan minggu ini: uang bebas <b>{rupiah(s.runway.freeMoney)}</b>, agenda sampai {fmtDay(addDays(s.today, 7))} <b>{rupiah(nextWeek)}</b>.</> }] : []),
  ]
  return items.map(({ key, icon: Icon = Bell, text, action }) => (
    <Card key={key} className="flex flex-wrap items-center gap-3 py-3.5!">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-amber-soft text-amber-ink"><Icon size={18} aria-hidden /></span>
      <p className="min-w-40 flex-1">{text}</p>{action && <div className="flex gap-2">{action}</div>}
    </Card>
  ))
}
