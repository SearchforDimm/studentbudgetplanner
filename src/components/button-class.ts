export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

const VARIANT = {
  primary: 'bg-primary text-surface hover:bg-primary-dark',
  outline: 'border border-line bg-surface text-primary hover:bg-hint',
  soft: 'bg-soft text-primary hover:bg-mint',
  ghost: 'text-primary hover:bg-hint',
  danger: 'text-danger-ink hover:bg-danger-soft',
}
export type Variant = keyof typeof VARIANT
export const buttonClass = (variant: Variant = 'primary', extra = '') =>
  cx('inline-flex min-h-[52px] items-center justify-center gap-2 rounded-btn px-4 text-center text-[15px] font-semibold transition-colors disabled:opacity-50', VARIANT[variant], extra)
