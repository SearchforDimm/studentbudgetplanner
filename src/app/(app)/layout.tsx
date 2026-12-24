import { CatatProvider } from '@/components/catat'
import { NavBar, Sidebar } from '@/components/nav'
import { getState } from '@/lib/data'
import { isLocal } from '@/lib/db'

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await getState(), r = s.runway
  return (
    <CatatProvider info={{ today: s.today, fake: isLocal && !!process.env.FAKE_TODAY, remainingToday: r.remainingToday, balance: s.balance, usage: s.usage.map(({ slug, spent, limit }) => ({ slug, spent, limit })) }}>
      <div data-wide className="lg:flex">
        <Sidebar profile={s.profile} days={r.runwayDays} total={r.daysToIncome} income={r.nextIncomeDate} />
        <main className="space-y-4 px-4 pt-6 pb-32 lg:mx-auto lg:w-full lg:max-w-[1280px] lg:min-w-0 lg:flex-1 lg:space-y-5 lg:px-10 lg:pt-7 lg:pb-12 print:p-0">{children}</main>
      </div>
      <NavBar />
    </CatatProvider>
  )
}
