import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { isLocal } from '@/lib/db'
import { googleToken, hasGoogle } from '@/lib/google'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  const google = !isLocal && hasGoogle ? await googleToken(request.nextUrl.searchParams) : null
  if (!google) redirect('/masuk?gagal=google')
  const { error } = await (await supabase()).auth.signInWithIdToken({ provider: 'google', ...google })
  if (error) console.error('Login Google ditolak Supabase:', error.code ?? error.message)
  redirect(error ? '/masuk?gagal=google' : '/')
}
