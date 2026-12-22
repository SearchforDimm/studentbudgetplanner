'use client'

import { Button } from '@/components/ui'

export default function ErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="grid min-h-[70dvh] place-content-center gap-3 px-6 text-center">
      <h1 className="text-[22px] font-extrabold">Halaman ini gagal dimuat</h1>
      <p className="text-muted">Datamu aman. Coba muat lagi, atau cek koneksi internetmu.</p>
      <Button onClick={retry}>Coba lagi</Button>
    </main>
  )
}
