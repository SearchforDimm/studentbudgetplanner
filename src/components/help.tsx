'use client'

import { ChevronDown, Search } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { sendFeedback } from '@/app/actions'
import { Button, Card, CardTitle, Chip, Field, inputClass } from './ui'
import { useAction } from './use-action'

const FAQ = [
  ['Daya tahan uang dihitung dari mana?', 'Uang bebas dibagi rata-rata belanja harianmu 7 hari terakhir. Kalau catatanmu belum sampai 3 hari, dipakai batas aman harian. Kebutuhan wajib tidak masuk rata-rata karena sudah disisihkan lebih dulu.'],
  ['Apa bedanya saldo dan uang bebas?', 'Saldo adalah semua uang yang kamu pegang. Uang bebas adalah saldo dikurangi kebutuhan wajib yang jatuh tempo sebelum uang masuk berikutnya, seperti laundry dan iuran. Tabungan tidak dihitung di keduanya.'],
  ['Kenapa batas harianku beda tiap hari?', 'Batasnya dihitung ulang setiap pagi: uang bebas dibagi sisa hari sampai uang masuk. Belanja lebih sedikit hari ini membuat batas besok naik. Kalau Adaptive Budget aktif, hari kuliah penuh juga mendapat batas lebih besar.'],
  ['Kalau kiriman telat, aku harus apa?', 'Ubah tanggalnya di Akun, bagian Uang masuk. Semua batas langsung dihitung ulang. Untuk melihat efeknya sebelum terjadi, buka Simulasi lalu pilih Stress Test.'],
  ['Apakah harus menyambungkan rekening bank?', 'Tidak. Semua transaksi kamu catat sendiri, dan app ini tidak punya akses ke rekening atau e-wallet mana pun.'],
  ['Bisa ekspor atau hapus dataku?', 'Bisa. Di Akun, bagian Data & privasi, kamu bisa mengunduh semua transaksi sebagai CSV atau menghapus akun beserta seluruh isinya.'],
] as const

export function Faq() {
  const [q, setQ] = useState('')
  const found = FAQ.filter((x) => x.join(' ').toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <div className="space-y-4 lg:space-y-0 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:p-5">
      <label className="relative block lg:mb-3"><span className="sr-only">Cari pertanyaan</span><Search size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" aria-hidden /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari pertanyaan, mis. uang bebas" className={`${inputClass} pl-11!`} /></label>
      <div className="max-lg:rounded-card max-lg:border max-lg:border-line max-lg:bg-surface max-lg:px-5 max-lg:pt-5 max-lg:pb-1">
      <h2 className="mb-1 text-[16px] font-bold lg:sr-only">Pertanyaan umum</h2>
      {found.map(([title, text]) => (
        <details key={title} name="faq" open={title === FAQ[0][0]} className="group border-t border-line first-of-type:border-t-0">
          <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 text-[15px] font-semibold">{title}<ChevronDown size={18} className="shrink-0 transition-transform group-open:rotate-180" aria-hidden /></summary>
          <p className="pb-4 leading-relaxed text-muted">{text}</p>
        </details>
      ))}
      <p aria-live="polite" className={found.length ? 'sr-only' : 'py-4 text-center text-muted'}>{found.length ? `${found.length} pertanyaan` : 'Tidak ada yang cocok. Kirim pertanyaanmu lewat masukan.'}</p>
      </div>
    </div>
  )
}

const KINDS = [['saran', 'Saran fitur'], ['masalah', 'Laporkan masalah'], ['lainnya', 'Lainnya']] as const
export function FeedbackForm() {
  const [v, setV] = useState<{ kind: (typeof KINDS)[number][0]; message: string }>({ kind: 'saran', message: '' })
  const [busy, run] = useAction()
  return (
    <Card>
      <CardTitle className="mb-3">Kirim masukan</CardTitle>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); run(() => sendFeedback(v), () => { setV({ ...v, message: '' }); toast.success('Masukan terkirim. Terima kasih!') }) }}>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Jenis masukan">{KINDS.map(([k, text]) => <Chip key={k} on={v.kind === k} onClick={() => setV({ ...v, kind: k })}>{text}</Chip>)}</div>
        <Field label="Pesan"><textarea required rows={4} maxLength={2000} value={v.message} onChange={(e) => setV({ ...v, message: e.target.value })} placeholder="Ceritakan yang kamu butuhkan" className={`${inputClass} py-3`} /></Field>
        <Button type="submit" className="w-full" busy={busy} disabled={!v.message.trim()}>Kirim</Button>
      </form>
    </Card>
  )
}
