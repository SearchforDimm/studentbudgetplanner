import { CatatProvider } from '@/components/catat'
import { NavBar } from '@/components/nav'
import { getState } from '@/lib/data'
import { isLocal } from '@/lib/db'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await getState()
  return (
    <CatatProvider info={{ today: s.today, fake: isLocal && !!process.env.FAKE_TODAY, remainingToday: s.runway.remainingToday, balance: s.balance }}>
      <main className="space-y-4 px-4 pt-6 pb-32">{children}</main>
      <NavBar />
    </CatatProvider>
  )
}
