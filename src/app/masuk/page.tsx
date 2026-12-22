import { Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { getUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Masuk' }

export default async function Page({ searchParams }: PageProps<'/masuk'>) {
  if (await getUser()) redirect('/')
  return (
    <main className="space-y-6 px-5 pt-10 pb-10">
      <div>
        <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary text-surface"><Wallet size={26} aria-hidden /></span>
        <h1 className="text-[26px] font-extrabold">Student Budget Planner</h1>
        <p className="mt-1 text-muted">Satu Web, Semua Kebutuhan Keuangan Mahasiswa</p>
      </div>
      <div className="flex items-center gap-4 rounded-card bg-primary px-5 py-4 text-surface">
        <span className="text-[42px] leading-none font-extrabold tracking-tighter" aria-hidden>12</span>
        <div><p className="font-bold">hari uangmu bisa bertahan</p><p className="text-[13px] text-[#dde6df]">Tahu jawabannya sebelum uang habis, bukan sesudahnya.</p></div>
      </div>
      <AuthForm failed={(await searchParams).gagal === '1'} />
    </main>
  )
}
