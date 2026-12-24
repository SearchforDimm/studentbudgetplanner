'use server'

import { redirect } from 'next/navigation'
import { getUser } from '@/lib/auth'
import { isLocal } from '@/lib/db'
import { googleUrl, hasGoogle } from '@/lib/google'
import { localAuth } from '@/lib/local-auth'
import { displayName, email, password } from '@/lib/schemas'
import { supabase } from '@/lib/supabase'

export type AuthState = { error?: string; message?: string; email?: string; name?: string } | null

const site = () => process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'

const AUTH_ERROR: Record<string, string> = {
  invalid_credentials: 'Email atau kata sandi salah.',
  // Supabase hanya mengirim kode ini kalau kata sandinya benar, jadi tidak membocorkan akun orang lain.
  email_not_confirmed: 'Emailmu belum dikonfirmasi. Buka link di email dari Supabase (cek juga folder spam). Kalau tidak ada, daftar lagi dengan email yang sama untuk kirim ulang.',
  user_already_exists: 'Email ini sudah terdaftar. Coba masuk.',
  over_email_send_rate_limit: 'Terlalu banyak email konfirmasi terkirim. Coba lagi sekitar satu jam lagi.',
  over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.',
  email_address_not_authorized: 'Email konfirmasi belum bisa dikirim ke alamat ini.',
}

export async function signIn(_: AuthState, form: FormData): Promise<AuthState> {
  const e = email.safeParse(form.get('email')), typed = String(form.get('email') ?? '')
  if (!e.success) return { error: e.error.issues[0].message, email: typed }
  const pw = String(form.get('password') ?? '')
  const error = isLocal ? ((await localAuth.signIn(e.data, pw)) ? null : { code: 'invalid_credentials' })
    : (await (await supabase()).auth.signInWithPassword({ email: e.data, password: pw })).error
  if (error) return { error: AUTH_ERROR[error.code ?? ''] ?? 'Masuk gagal. Coba lagi sebentar.', email: typed }
  redirect('/')
}

export async function signUp(_: AuthState, form: FormData): Promise<AuthState> {
  const back = { email: String(form.get('email') ?? ''), name: String(form.get('name') ?? '') }
  const n = displayName.safeParse(form.get('name')), e = email.safeParse(form.get('email')), p = password.safeParse(form.get('password'))
  if (!n.success || !e.success || !p.success) return { ...back, error: (n.error ?? e.error ?? p.error)!.issues[0].message }
  if (isLocal) {
    if (!(await localAuth.signUp(e.data, p.data, n.data))) return { ...back, error: 'Email ini sudah terdaftar. Coba masuk.' }
  } else {
    const { data, error } = await (await supabase()).auth.signUp({ email: e.data, password: p.data, options: { data: { name: n.data }, emailRedirectTo: `${site()}/auth/callback` } })
    if (error) return { ...back, error: AUTH_ERROR[error.code ?? ''] ?? 'Pendaftaran gagal. Coba lagi sebentar.' }
    if (!data.session) return { ...back, message: 'Cek emailmu untuk konfirmasi, lalu masuk.' }
  }
  redirect('/onboarding/saldo')
}

export async function signInGoogle(): Promise<AuthState> {
  if (isLocal) return { error: 'Login Google butuh Supabase. Di mode lokal, pakai email.' }
  if (hasGoogle) redirect(await googleUrl())
  // Tanpa GOOGLE_CLIENT_ID dan GOOGLE_CLIENT_SECRET, tetap lewat alamat Supabase.
  const { data, error } = await (await supabase()).auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${site()}/auth/callback` } })
  if (error || !data.url) return { error: 'Login Google sedang bermasalah. Coba lagi.' }
  redirect(data.url)
}

export async function requestReset(_: AuthState, form: FormData): Promise<AuthState> {
  const e = email.safeParse(form.get('email'))
  if (!e.success) return { error: e.error.issues[0].message, email: String(form.get('email') ?? '') }
  if (isLocal) {
    const token = await localAuth.resetToken(e.data)
    if (token) console.log(`[mode lokal] Link reset sandi: ${site()}/auth/callback?reset=${token}`)
  } else await (await supabase()).auth.resetPasswordForEmail(e.data, { redirectTo: `${site()}/auth/callback?next=/sandi-baru` })
  // Jawaban selalu sama supaya tidak membocorkan email mana yang terdaftar.
  return { message: 'Kalau email itu terdaftar, link reset sudah dikirim.' }
}

export async function setPassword(_: AuthState, form: FormData): Promise<AuthState> {
  const p = password.safeParse(form.get('password'))
  if (!p.success) return { error: p.error.issues[0].message }
  const user = await getUser()
  if (!user) return { error: 'Link reset sudah kedaluwarsa. Minta yang baru.' }
  if (isLocal) await localAuth.setPassword(user.id, p.data)
  else if ((await (await supabase()).auth.updateUser({ password: p.data })).error) return { error: 'Kata sandi gagal diganti. Coba sandi lain.' }
  redirect('/')
}

export async function signOut() {
  if (isLocal) await localAuth.signOut()
  else await (await supabase()).auth.signOut()
  redirect('/masuk')
}
