import { ChevronRight, CircleHelp, LogOut, Target } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { signOut } from '@/app/auth-actions'
import { Card } from '@/components/bits'
import { buttonClass } from '@/components/button-class'
import { BalanceForm, DataCard, NotificationCard, ProfileForm, SourcesCard } from '@/components/profile'
import { requireUser } from '@/lib/auth'
import { getState } from '@/lib/data'
import { SOURCE_NAME } from '@/lib/mutations'

export const metadata: Metadata = { title: 'Akun' }

export default async function Page() {
  const s = await getState(), user = await requireUser()
  return (
    <>
      <header className="flex items-end justify-between gap-4">
        <div><h1 className="text-[22px] font-extrabold lg:text-[30px] lg:leading-tight">Akun</h1><p className="text-[13px] text-muted lg:mt-1 lg:text-[15px]">Profil, uang masuk, dan notifikasi.</p></div>
        <form action={signOut}><button type="submit" className={buttonClass('outline', 'min-h-11!')}><LogOut size={16} aria-hidden />Keluar</button></form>
      </header>
      <Card className="py-1! lg:hidden">
        {([['/tabungan', Target, 'Tabungan & dana darurat'], ['/bantuan', CircleHelp, 'Bantuan']] as const).map(([href, Icon, label]) => <Link key={href} href={href} className="flex min-h-[52px] items-center gap-3 border-t border-line font-semibold first:border-t-0"><Icon size={18} className="text-primary" aria-hidden />{label}<ChevronRight size={18} className="ml-auto" aria-hidden /></Link>)}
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
    </>
  )
}
