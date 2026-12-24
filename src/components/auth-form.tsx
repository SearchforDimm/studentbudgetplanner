'use client'

import { Eye, EyeOff, Lock, Mail, UserRound, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { useActionState, useState, type ComponentProps } from 'react'
import { requestReset, setPassword, signIn, signInGoogle, signUp, type AuthState } from '@/app/auth-actions'
import { Button, Segmented, inputClass } from './ui'

function IconInput({ label, icon: Icon, ...p }: ComponentProps<'input'> & { label: string; icon: LucideIcon }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[13px] font-medium">{label}</span>
      <span className="relative block"><Icon size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-primary" aria-hidden /><input {...p} required className={`${inputClass} pl-11!`} /></span>
    </label>
  )
}
function PasswordInput({ label = 'Kata sandi', isNew }: { label?: string; isNew?: boolean }) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <IconInput label={label} icon={Lock} name="password" type={show ? 'text' : 'password'} autoComplete={isNew ? 'new-password' : 'current-password'} minLength={isNew ? 8 : undefined} placeholder={isNew ? 'Minimal 8 karakter' : undefined} />
      <button type="button" onClick={() => setShow(!show)} aria-label={show ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} className="absolute right-1 bottom-1 grid size-11 place-items-center text-primary">{show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}</button>
    </div>
  )
}
const Notice = ({ state }: { state: AuthState }) => (
  <div aria-live="polite">
    {state?.error && <p role="alert" className="rounded-btn bg-danger-soft px-4 py-3 text-danger-ink">{state.error}</p>}
    {state?.message && <p className="rounded-btn bg-hint px-4 py-3 text-primary">{state.message}</p>}
  </div>
)

const FAILED = new Map([
  ['1', 'Link-nya tidak bisa dibuka. Kalau tadi konfirmasi email, coba langsung masuk.'],
  ['google', 'Login Google gagal atau dibatalkan. Coba lagi.'],
])

export function AuthForm({ failed }: { failed: string }) {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  return (
    <div className="space-y-5">
      <div className="hidden lg:block"><h1 className="text-[32px] leading-tight font-extrabold tracking-tight">{mode === 'in' ? 'Selamat datang lagi' : 'Buat akun'}</h1><p className="mt-1.5 mb-7 text-[15px] text-muted">{mode === 'in' ? 'Masuk untuk lanjut mencatat dan melihat daya tahan uangmu.' : 'Atur saldo dan uang masuk, lalu lihat uangmu cukup sampai kapan.'}</p></div>
      <Segmented label="Masuk atau daftar" value={mode} onChange={setMode} options={[['in', 'Masuk'], ['up', 'Daftar']]} />
      <Credentials key={mode} mode={mode} failed={failed} />
    </div>
  )
}

function Credentials({ mode, failed }: { mode: 'in' | 'up'; failed: string }) {
  const up = mode === 'up'
  const [state, action, busy] = useActionState(up ? signUp : signIn, FAILED.has(failed) ? { error: FAILED.get(failed) } : null)
  const [google, googleAction, googleBusy] = useActionState(signInGoogle, null)
  return (
    <>
      <form action={action} className="space-y-4">
        {up && <IconInput label="Nama panggilan" icon={UserRound} name="name" autoComplete="given-name" maxLength={40} defaultValue={state?.name} />}
        <IconInput label="Email" icon={Mail} name="email" type="email" autoComplete="email" defaultValue={state?.email} />
        <PasswordInput isNew={up} />
        {!up && <p className="text-right"><Link href="/lupa-sandi" className="inline-flex min-h-11 items-center text-[13px] font-semibold text-primary">Lupa kata sandi?</Link></p>}
        <Notice state={state ?? google} />
        <Button type="submit" className="w-full" busy={busy}>{up ? 'Daftar' : 'Masuk'}</Button>
      </form>
      <p className="flex items-center gap-3 text-[13px] text-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">atau</p>
      <form action={googleAction}><Button type="submit" variant="outline" className="w-full" busy={googleBusy}>{up ? 'Daftar' : 'Masuk'} dengan Google</Button></form>
    </>
  )
}

export function ResetForm() {
  const [state, action, busy] = useActionState(requestReset, null)
  return (
    <form action={action} className="space-y-4">
      <IconInput label="Email" icon={Mail} name="email" type="email" autoComplete="email" defaultValue={state?.email} />
      <Notice state={state} />
      <Button type="submit" className="w-full" busy={busy}>Kirim link reset</Button>
    </form>
  )
}
export function NewPasswordForm() {
  const [state, action, busy] = useActionState(setPassword, null)
  return (
    <form action={action} className="space-y-4">
      <PasswordInput label="Kata sandi baru" isNew />
      <Notice state={state} />
      <Button type="submit" className="w-full" busy={busy}>Simpan kata sandi</Button>
    </form>
  )
}
