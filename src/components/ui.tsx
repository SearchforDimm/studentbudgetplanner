'use client'

import { ChevronDown, X, type LucideIcon } from 'lucide-react'
import { Dialog, Switch as RSwitch } from 'radix-ui'
import { useId, type ComponentProps, type ReactNode } from 'react'
import { fmtFull, type Day } from '@/lib/date'
import { parseRupiah, rupiah } from '@/lib/format'
import { buttonClass, cx, type Variant } from './button-class'

export { cx }
export * from './bits'

export function Button({ variant = 'primary', className, busy, children, ...p }: ComponentProps<'button'> & { variant?: Variant; busy?: boolean }) {
  return <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={buttonClass(variant, className)}>{busy ? 'Sebentar…' : children}</button>
}

export function Chip({ on, icon: Icon, className, children, ...p }: ComponentProps<'button'> & { on?: boolean; icon?: LucideIcon }) {
  return (
    <button type="button" aria-pressed={on} {...p}
      className={cx('inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-4 text-[13px] font-semibold transition-colors disabled:opacity-50',
        on ? 'border-primary bg-primary text-surface' : 'border-line bg-surface text-ink hover:bg-hint', className)}>
      {Icon && <Icon size={16} aria-hidden />}{children}
    </button>
  )
}

export function Segmented<T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: readonly (readonly [T, string])[]; label: string }) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-btn bg-segment p-1">
      {options.map(([v, text]) => (
        <label key={v} className={cx('grid min-h-11 flex-1 cursor-pointer place-items-center rounded-[11px] text-center text-[14px] font-semibold has-focus-visible:outline-2 has-focus-visible:outline-primary',
          v === value ? 'bg-surface text-primary shadow-sm' : 'text-muted')}>
          <input type="radio" className="sr-only" name={name} checked={v === value} onChange={() => onChange(v)} />{text}
        </label>
      ))}
    </div>
  )
}

export const inputClass = 'min-h-[52px] w-full rounded-btn border border-line bg-white px-4 text-[15px] font-medium'
export function Select({ className, ...p }: ComponentProps<'select'>) {
  return <span className="relative block"><select {...p} className={cx(inputClass, 'appearance-none truncate pr-10!', className)} /><ChevronDown size={18} className="pointer-events-none absolute top-1/2 right-3.5 -translate-y-1/2" aria-hidden /></span>
}

export function Field({ label, error, children, className }: { label: string; error?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      {children}
      {error && <span role="alert" className="mt-1 block text-[13px] text-danger-ink">{error}</span>}
    </label>
  )
}

export function AmountInput({ value, onChange, className, ...p }: Omit<ComponentProps<'input'>, 'value' | 'onChange'> & { value: number; onChange: (n: number) => void }) {
  return <input placeholder="Rp0" {...p} inputMode="numeric" autoComplete="off" value={value ? rupiah(value) : ''} onChange={(e) => onChange(parseRupiah(e.target.value))} className={cx(inputClass, 'font-semibold', className)} />
}

/** Input tanggal bawaan browser, ditampilkan dalam format Indonesia. */
export function DateInput({ value, onChange, min, max, text, icon: Icon, label }: { value: Day | ''; onChange: (d: Day) => void; min?: Day; max?: Day; text?: string; icon?: LucideIcon; label?: string }) {
  return (
    <span className="relative flex min-h-[52px] items-center gap-2.5 rounded-btn border border-line bg-white px-4 text-[14px] font-medium has-focus-visible:outline-2 has-focus-visible:outline-primary">
      {Icon && <Icon size={18} className="shrink-0 text-primary" aria-hidden />}
      <span className={cx('flex-1 truncate', !value && 'text-muted')} aria-hidden>{text ?? (value ? fmtFull(value) : 'Pilih tanggal')}</span>
      <ChevronDown size={18} aria-hidden />
      <input type="date" aria-label={label} value={value} min={min} max={max} className="absolute inset-0 h-full w-full opacity-0"
        onChange={(e) => e.target.value && onChange(e.target.value)} onClick={(e) => { try { e.currentTarget.showPicker() } catch {} }} />
    </span>
  )
}

export const Switch = ({ checked, onChange, label, id }: { checked: boolean; onChange: (v: boolean) => void; label: string; id?: string }) => (
  <RSwitch.Root id={id} checked={checked} onCheckedChange={onChange} aria-label={label} className="relative h-8 w-[52px] shrink-0 rounded-full bg-[#8d948b] transition-colors before:absolute before:-inset-2 data-[state=checked]:bg-primary">
    <RSwitch.Thumb className="block size-6 translate-x-1 rounded-full bg-white transition-transform data-[state=checked]:translate-x-6" />
  </RSwitch.Root>
)

export function Sheet({ title, onClose, children, icon }: { title: string; onClose: () => void; children: ReactNode; icon?: ReactNode }) {
  return (
    <Dialog.Root open onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 animate-fade bg-black/50" />
        <Dialog.Content aria-describedby={undefined} className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[92dvh] w-full max-w-[480px] animate-sheet flex-col rounded-t-[24px] bg-surface outline-none lg:inset-y-0 lg:my-auto lg:h-fit lg:animate-fade lg:rounded-[24px]">
          <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-track lg:hidden" aria-hidden />
          <div className="overflow-y-auto overscroll-contain px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:p-6">
            <div className="mb-4 flex min-h-11 items-start justify-between gap-3">
              {icon ?? <Dialog.Title className="self-center text-[19px] font-bold">{title}</Dialog.Title>}
              <Dialog.Close aria-label="Tutup" className="grid size-11 shrink-0 place-items-center rounded-full bg-hint"><X size={18} aria-hidden /></Dialog.Close>
            </div>
            {icon && <Dialog.Title className="mb-2 text-[21px] font-bold">{title}</Dialog.Title>}
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
