import { Check, Wallet } from 'lucide-react'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { SegmentBar } from '@/components/runway-card'
import { getUser } from '@/lib/auth'

export const metadata: Metadata = { title: 'Masuk' }

export default async function Page({ searchParams }: PageProps<'/masuk'>) {
  if (await getUser()) redirect('/')
  return (
    <main data-wide className="lg:grid lg:min-h-dvh lg:grid-cols-[53fr_47fr]">
      <div className="hidden flex-col justify-between gap-10 bg-primary p-14 text-surface lg:flex">
        <p className="flex items-center gap-3 text-[17px] font-bold"><span className="grid size-11 place-items-center rounded-xl bg-surface text-primary"><Wallet size={20} aria-hidden /></span>Student Budget Planner</p>
        <div className="max-w-[560px]">
          <p className="text-[48px] leading-[1.1] font-extrabold tracking-tight xl:text-[56px]">Uang gue kuat sampai kapan?</p>
          <p className="mt-5 text-[17px] leading-relaxed text-[#dde6df]">Satu web untuk semua kebutuhan keuangan mahasiswa. Tahu jawabannya sebelum uang habis, bukan sesudahnya.</p>
          <div className="mt-10 rounded-card bg-white/10 p-6"><p className="mb-3 text-[32px] leading-none font-extrabold tracking-tight">12 hari</p><SegmentBar total={12} filled={12} /><p className="mt-3 text-[13px] text-[#dde6df]">Contoh: saldo Rp600.000, kebutuhan wajib Rp180.000, batas Rp35.000/hari sampai kiriman berikutnya.</p></div>
        </div>
        <ul className="space-y-3">{['Prediksi berapa hari uangmu bertahan', 'Simulasi dulu sebelum beli sesuatu', 'Biaya UTS, laundry, dan iuran ikut dihitung'].map((t) => <li key={t} className="flex items-center gap-3 font-medium"><span className="grid size-6 place-items-center rounded-full bg-mint text-primary"><Check size={14} aria-hidden /></span>{t}</li>)}</ul>
      </div>
      <div className="space-y-6 px-5 pt-10 pb-10 lg:my-auto lg:w-full lg:max-w-[480px] lg:justify-self-center lg:px-8">
        <div className="lg:hidden">
          <span className="mb-4 grid size-14 place-items-center rounded-2xl bg-primary text-surface"><Wallet size={26} aria-hidden /></span>
          <h1 className="text-[26px] font-extrabold">Student Budget Planner</h1>
          <p className="mt-1 text-muted">Satu Web, Semua Kebutuhan Keuangan Mahasiswa</p>
        </div>
        <div className="flex items-center gap-4 rounded-card bg-primary px-5 py-4 text-surface lg:hidden">
          <span className="text-[42px] leading-none font-extrabold tracking-tighter" aria-hidden>12</span>
          <div><p className="font-bold">hari uangmu bisa bertahan</p><p className="text-[13px] text-[#dde6df]">Tahu jawabannya sebelum uang habis, bukan sesudahnya.</p></div>
        </div>
        <AuthForm failed={String((await searchParams).gagal ?? '')} />
      </div>
    </main>
  )
}
