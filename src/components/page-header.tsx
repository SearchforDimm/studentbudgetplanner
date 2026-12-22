import { UserRound } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'

export const PageHeader = ({ title, over, under }: { title: string; over?: ReactNode; under?: ReactNode }) => (
  <header className="flex items-center justify-between">
    <div>{over && <p className="text-[13px]">{over}</p>}<h1 className="text-[22px] font-extrabold">{title}</h1>{under && <p className="text-[13px] text-muted">{under}</p>}</div>
    <Link href="/profil" aria-label="Profil" className="grid size-11 place-items-center rounded-full border border-line bg-surface text-primary"><UserRound size={20} aria-hidden /></Link>
  </header>
)
