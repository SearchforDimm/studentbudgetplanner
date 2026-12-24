import type { Metadata } from 'next'
import { NewPasswordForm } from '@/components/auth-form'
import { requireUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Kata sandi baru' }

export default async function Page() {
  const user = await requireUser()
  return (
    <main className="space-y-6 px-5 pt-10">
      <div><h1 className="text-[26px] font-extrabold">Buat kata sandi baru</h1><p className="mt-1 text-muted">Untuk akun {user.email}.</p></div>
      <NewPasswordForm />
    </main>
  )
}
