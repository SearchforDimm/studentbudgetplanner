import { ChevronRight, CircleHelp, LogOut, Target } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { signOut } from '@/app/auth-actions'
import { Card, IconTile } from '@/components/bits'
import { buttonClass } from '@/components/button-class'
import { BackLink } from '@/components/page-header'
import { BalanceForm, DataCard, Identity, NotificationCard, ProfileForm, SourcesCard } from '@/components/profile'
import { requireUser } from '@/lib/auth'
import { getState, loadGoals } from '@/lib/data'
import { asUser } from '@/lib/db'
import { rupiah } from '@/lib/format'
import { SOURCE_NAME } from '@/lib/mutations'

export const metadata: Metadata = { title: 'Akun' }

export default async function Page() {
  const s = await getState(), user = await requireUser()
  const fund = (await asUser(user.id, loadGoals)).find((g) => g.kind === 'emergency')
  return (
    <>
      <header className="lg:hidden"><BackLink /><Identity profile={s.profile} email={user.email} main /></header>
      <header className="hidden items-end justify-between gap-4 lg:flex">
        <div><h1 className="text-[22px] font-extrabold lg:text-[30px] lg:leading-tight">Akun</h1><p className="text-[13px] text-muted lg:mt-1 lg:text-[15px]">Profil, uang masuk, dan notifikasi.</p></div>
        <form action={signOut}><button type="submit" className={buttonClass('outline', 'min-h-11!')}><LogOut size={16} aria-hidden />Keluar</button></form>
      </header>
      <Card className="py-1! lg:hidden">
        {([['/tabungan', Target, 'Tabungan & dana darurat', fund ? `Dana darurat ${rupiah(fund.saved)} · ${Math.min(100, Math.floor((fund.saved / fund.target) * 100))}%` : 'Belum ada dana darurat'], ['/bantuan', CircleHelp, 'Tentang & bantuan', 'FAQ dan kirim masukan']] as const).map(([href, icon, label, sub]) => <Link key={href} href={href} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0"><IconTile icon={icon} /><span><b className="block font-semibold">{label}</b><span className="text-[12px] text-muted">{sub}</span></span><ChevronRight size={18} className="ml-auto" aria-hidden /></Link>)}
      </Card>
      <div className="grid items-start gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-2">
        <ProfileForm profile={s.profile} busyDays={s.busyDays} email={user.email} />
        <div className="space-y-4 lg:space-y-5">
          <SourcesCard sources={s.sources.map((x) => ({ ...x, name: SOURCE_NAME[x.kind] }))} today={s.today} />
          <BalanceForm key={s.balance} balance={s.balance} />
          <NotificationCard alerts={s.alerts} />
          <DataCard />
        </div>
      </div>
      <form action={signOut} className="lg:hidden"><button type="submit" className={buttonClass('outline', 'w-full')}><LogOut size={16} aria-hidden />Keluar</button></form>
    </>
  )
}
