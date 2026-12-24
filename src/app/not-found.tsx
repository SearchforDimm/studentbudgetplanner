import Link from 'next/link'
import { buttonClass } from '@/components/button-class'

export default function NotFound() {
  return (
    <main className="grid min-h-[70dvh] place-content-center gap-3 px-6 text-center">
      <h1 className="text-[22px] font-extrabold">Halaman tidak ditemukan</h1>
      <Link href="/" className={buttonClass()}>Ke Beranda</Link>
    </main>
  )
}
