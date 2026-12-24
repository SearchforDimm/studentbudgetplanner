import 'server-only'
import { createHash, randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'

// Login Google lewat domain sendiri, supaya layar Google menampilkan alamat web ini dan bukan alamat Supabase.
const PATH = '/auth/google', COOKIE = 'sbp_google'
const id = process.env.GOOGLE_CLIENT_ID, secret = process.env.GOOGLE_CLIENT_SECRET
const redirectUri = () => new URL(PATH, process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').href
const hash = (s: string) => createHash('sha256').update(s).digest('hex')

export const hasGoogle = Boolean(id && secret)

export async function googleUrl() {
  const raw = randomBytes(32).toString('hex')
  ;(await cookies()).set(COOKIE, raw, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: PATH, maxAge: 600 })
  // Hash yang sama dipakai untuk state (cegah login titipan) dan nonce (dicek Supabase terhadap nilai aslinya).
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
    client_id: id!, redirect_uri: redirectUri(), response_type: 'code', scope: 'openid email profile',
    state: hash(raw), nonce: hash(raw), prompt: 'select_account',
  })}`
}

/** Menukar kode dari Google dengan token untuk `signInWithIdToken`. Null kalau gagal atau bukan dari browser yang sama. */
export async function googleToken(params: URLSearchParams) {
  const jar = await cookies(), nonce = jar.get(COOKIE)?.value, code = params.get('code')
  jar.delete({ name: COOKIE, path: PATH })
  if (!nonce || !code || params.get('state') !== hash(nonce)) return null
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    body: new URLSearchParams({ code, client_id: id!, client_secret: secret!, redirect_uri: redirectUri(), grant_type: 'authorization_code' }),
  }).catch(() => null)
  const body = await res?.json().catch(() => null) as { id_token?: string; access_token?: string; error?: string } | null
  if (!res?.ok || !body?.id_token) { console.error('Login Google gagal di penukaran kode:', body?.error ?? res?.status ?? 'jaringan'); return null }
  return { token: body.id_token, access_token: body.access_token, nonce }
}
