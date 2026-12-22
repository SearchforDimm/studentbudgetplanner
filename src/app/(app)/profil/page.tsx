import type { Metadata } from 'next'
import { signOut } from '@/app/auth-actions'
import { BalanceForm, ProfileForm, SourceForm } from '@/components/profile'
import { Button } from '@/components/ui'
import { requireUser } from '@/lib/auth'
import { getState } from '@/lib/data'
import { SOURCE_NAME } from '@/lib/mutations'

export const metadata: Metadata = { title: 'Profil' }

export default async function Page() {
  const s = await getState(), user = await requireUser()
  return (
    <>
      <header><h1 className="text-[22px] font-extrabold">Profil</h1><p className="text-[13px] text-muted">{user.email}</p></header>
      <BalanceForm key={s.balance} balance={s.balance} />
      {s.sources.map((x) => <SourceForm key={x.id + x.nextDate + x.amount} source={x} name={SOURCE_NAME[x.kind]} today={s.today} />)}
      <ProfileForm name={s.name} busyDays={s.busyDays} />
      <form action={signOut}><Button type="submit" variant="outline" className="w-full">Keluar</Button></form>
    </>
  )
}
