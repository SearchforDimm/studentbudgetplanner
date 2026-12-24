import type { Metadata } from 'next'
import { CardTitle } from '@/components/bits'
import { Faq, FeedbackForm } from '@/components/help'
import { BackLink, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Bantuan' }

export default function Page() {
  return (
    <>
      <PageHeader title="Tentang & Bantuan" under="Jawaban cepat soal cara aplikasi menghitung uangmu." back={<BackLink href="/profil">Akun</BackLink>} />
      <div className="grid items-start gap-4 *:min-w-0 lg:gap-5 xl:grid-cols-[1.5fr_1fr]">
        <Faq />
        <div className="space-y-4 lg:space-y-5">
          <FeedbackForm />
          <section className="rounded-card bg-soft p-5 lg:bg-primary lg:p-6 lg:text-surface"><CardTitle><span className="lg:hidden">Tentang </span>Student Budget Planner</CardTitle><p className="mt-2 leading-relaxed lg:text-[#dde6df]">Web perencana anggaran untuk mahasiswa, dibuat oleh Kelompok 4 PTIK Universitas Negeri Jakarta untuk mata kuliah Desain Web 2026.</p><p className="mt-2 text-[12px] font-semibold">Versi desain 1.0 · Oktober 2026</p></section>
        </div>
      </div>
    </>
  )
}
