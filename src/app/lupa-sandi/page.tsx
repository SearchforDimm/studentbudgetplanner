import { ChevronLeft } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { ResetForm } from '@/components/auth-form'

export const metadata: Metadata = { title: 'Lupa kata sandi' }

export default function Page() {
  return (
    <main className="space-y-6 px-5 pt-6">
      <Link href="/masuk" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary"><ChevronLeft size={18} aria-hidden />Masuk</Link>
      <div><h1 className="text-[26px] font-extrabold">Lupa kata sandi?</h1><p className="mt-1 text-muted">Kami kirim link untuk membuat kata sandi baru ke emailmu.</p></div>
      <ResetForm />
    </main>
  )
}
