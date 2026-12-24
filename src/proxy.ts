import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

/** Menyegarkan sesi Supabase. Pengecekan akses ada di layout dan di setiap Server Action. */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request })
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) return response
  const client = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        list.forEach((c) => request.cookies.set(c.name, c.value))
        response = NextResponse.next({ request })
        list.forEach((c) => response.cookies.set(c.name, c.value, c.options))
      },
    },
  })
  await client.auth.getClaims()
  return response
}

export const config = { matcher: ['/((?!_next/|sw.js|manifest.webmanifest|offline.html|icon|apple-icon|.*\\.png$).*)'] }
