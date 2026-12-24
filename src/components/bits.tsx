// Tanpa 'use client': dipakai Server Component yang mengirim ikon sebagai prop.
import type { LucideIcon } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from './button-class'

export { cx } from './button-class'
export const Card = ({ className, ...p }: ComponentProps<'section'>) => <section {...p} className={cx('rounded-card border border-line bg-surface p-5', className)} />
export const CardTitle = ({ className, ...p }: ComponentProps<'h2'>) => <h2 {...p} className={cx('text-[16px] font-bold lg:text-[18px]', className)} />

const TONE = { ok: 'bg-soft text-primary', warn: 'bg-amber-soft text-amber-ink', over: 'bg-danger-soft text-danger-ink' }
export type Tone = keyof typeof TONE
export const Badge = ({ tone = 'ok', children }: { tone?: Tone; children: ReactNode }) =>
  <span className={cx('inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[12px] font-bold', TONE[tone])}>{children}</span>

export const IconTile = ({ icon: Icon, tone = 'ok' }: { icon: LucideIcon; tone?: Tone }) =>
  <span className={cx('grid size-10 shrink-0 place-items-center rounded-xl', TONE[tone])}><Icon size={18} aria-hidden /></span>

export const FILL = { ok: 'bg-primary', warn: 'bg-amber', over: 'bg-danger' }
export function Progress({ value, tone = 'ok', label, fill, track = 'bg-track' }: { value: number; tone?: Tone; label: string; fill?: string; track?: string }) {
  const v = Math.min(100, Math.max(0, Math.round(value)))
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={v} aria-valuemin={0} aria-valuemax={100} className={cx('h-2 overflow-hidden rounded-full', track)}>
      <div className={cx('h-full rounded-full transition-[width] duration-500', fill ?? FILL[tone])} style={{ width: `${v}%` }} />
    </div>
  )
}

export const Avatar = ({ name, src, dark, className = 'size-10 text-[16px]' }: { name: string; src: string | null; dark?: boolean; className?: string }) => src
  // eslint-disable-next-line @next/next/no-img-element -- data URL kecil dari profil, tidak perlu dioptimalkan
  ? <img src={src} alt="" className={cx('shrink-0 rounded-full object-cover', className)} />
  : <span aria-hidden className={cx('grid shrink-0 place-items-center rounded-full font-extrabold', dark ? 'bg-primary text-surface' : 'bg-soft text-primary', className)}>{name.slice(0, 1).toUpperCase()}</span>

/** Baris daftar: ikon, judul, keterangan, nilai di kanan. */
export function Row({ icon, tone, title, sub, subTone, right, children }: { icon?: LucideIcon; tone?: Tone; title: ReactNode; sub?: ReactNode; subTone?: string; right?: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-t border-line py-3 first:border-t-0">
      <div className="flex items-center gap-3">
        {icon && <IconTile icon={icon} tone={tone} />}
        <div className="min-w-0 flex-1">
          <p className="truncate text-[14px] font-semibold">{title}</p>
          {sub && <p className={cx('text-[12px]', subTone ?? 'text-muted')}>{sub}</p>}
        </div>
        {right && <div className="shrink-0 text-right text-[14px] font-bold">{right}</div>}
      </div>
      {children}
    </div>
  )
}

