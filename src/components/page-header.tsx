import { UserRound } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

/** `actions` hanya tampil di desktop; di HP tombolnya ada di badan halaman. */
export const PageHeader = ({ title, over, under, actions }: { title: ReactNode; over?: ReactNode; under?: ReactNode; actions?: ReactNode }) => (
  <header className="flex items-center justify-between gap-4 lg:items-end">
    <div className="min-w-0">{over && <p className="text-[13px]">{over}</p>}<h1 className="text-[22px] font-extrabold lg:text-[30px] lg:leading-tight">{title}</h1>{under && <p className="text-[13px] text-muted lg:mt-1 lg:text-[15px]">{under}</p>}</div>
    <Link href="/profil" aria-label="Profil" className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-surface text-primary lg:hidden print:hidden"><UserRound size={20} aria-hidden /></Link>
    {actions && <div className="hidden shrink-0 gap-2.5 lg:flex print:hidden">{actions}</div>}
  </header>
)
