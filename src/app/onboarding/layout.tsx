import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { loadSetup } from '@/lib/data'
import { asUser } from '@/lib/db'

export const metadata: Metadata = { title: 'Pengaturan awal' }

export default async function Layout({ children }: { children: React.ReactNode }) {
  const user = await requireUser()
  if ((await asUser(user.id, loadSetup))?.onboarded) redirect('/')
  return children
}
