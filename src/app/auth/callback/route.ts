import { redirect } from 'next/navigation'
import type { NextRequest } from 'next/server'
import { isLocal } from '@/lib/db'
import { localAuth } from '@/lib/local-auth'
import { supabase } from '@/lib/supabase'

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams
  const reset = p.get('reset'), code = p.get('code')
  let ok = false
  if (isLocal && reset) ok = await localAuth.startReset(reset)
  else if (!isLocal && code) ok = !(await (await supabase()).auth.exchangeCodeForSession(code)).error
  if (!ok) redirect('/masuk?gagal=1')
  redirect(reset || p.get('next') === '/sandi-baru' ? '/sandi-baru' : '/')
}
