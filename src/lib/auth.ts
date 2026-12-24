import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { isLocal } from './db'
import { localAuth } from './local-auth'
import { supabase } from './supabase'

export type User = { id: string; email: string; name: string | null }

export const getUser = cache(async (): Promise<User | null> => {
  if (isLocal) return localAuth.user()
  const { data } = await (await supabase()).auth.getClaims()
  if (!data) return null
  const meta = data.claims.user_metadata as { name?: string; full_name?: string } | undefined
  return { id: data.claims.sub, email: String(data.claims.email ?? ''), name: meta?.name ?? meta?.full_name ?? null }
})

export async function requireUser(): Promise<User> {
  return (await getUser()) ?? redirect('/masuk')
}
