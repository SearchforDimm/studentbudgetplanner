'use client'

import { useTransition } from 'react'
import { toast } from 'sonner'
import type { Result } from '@/app/actions'

/** Jalankan Server Action; kegagalan apa pun (termasuk offline) muncul sebagai toast. */
export function useAction() {
  const [busy, start] = useTransition()
  const run = <T,>(action: () => Promise<Result<T>>, done?: (data: T) => void) =>
    start(async () => {
      try {
        const r = await action()
        if (r.ok) done?.(r.data)
        else toast.error(r.error)
      } catch {
        toast.error('Tidak terhubung. Cek internetmu lalu coba lagi.')
      }
    })
  return [busy, run] as const
}
