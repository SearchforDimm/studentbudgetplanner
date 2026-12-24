import { Check, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { cx } from './bits'

const LABELS = ['Saldo sekarang', 'Uang masuk berikutnya', 'Kebutuhan wajib', 'Jadwal akademik']

/** Panel kiri onboarding di desktop. `at` = langkah yang sedang diisi; 4 berarti semuanya selesai. */
export const SetupPanel = ({ title, text, at, subs, children }: { title: string; text: string; at: number; subs: string[]; children?: ReactNode }) => (
  <aside aria-label="Langkah pengaturan awal" className="hidden flex-col bg-primary p-7 pt-8 text-surface lg:flex">
    <p className="flex items-center gap-3 text-[15px] font-bold"><span className="grid size-10 place-items-center rounded-xl bg-surface text-primary"><Wallet size={18} aria-hidden /></span>Student Budget Planner</p>
    <p className="mt-7 text-[24px] leading-tight font-extrabold tracking-tight xl:whitespace-nowrap">{title}</p>
    <p className="mt-2 text-[#dde6df]">{text}</p>
    <ol className="my-7 space-y-1.5">
      {LABELS.map((label, i) => (
        <li key={label} aria-current={i === at ? 'step' : undefined} className={cx('flex items-center gap-3.5 rounded-btn px-3.5 py-2.5', i === at && 'bg-white/12')}>
          <span aria-hidden className={cx('grid size-8 shrink-0 place-items-center rounded-full font-bold', i < at ? 'bg-mint text-primary' : i === at ? 'bg-surface text-primary' : 'border border-white/40')}>{i < at ? <Check size={16} /> : i + 1}</span>
          <span className="min-w-0"><b className="block font-semibold">{label}</b><span className="block truncate text-[12px] text-[#dde6df]">{subs[i]}</span></span>
        </li>
      ))}
    </ol>
    {children}
    <p className="mt-auto pt-7 text-[12px] leading-relaxed text-[#dde6df]">Data hanya dipakai untuk menghitung anggaranmu dan tidak tersambung ke rekening bank.</p>
  </aside>
)
