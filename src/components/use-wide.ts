'use client'

import { useSyncExternalStore } from 'react'

const QUERY = '(min-width: 1280px)'
const subscribe = (cb: () => void) => { const m = matchMedia(QUERY); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }
/** Untuk grafik yang propertinya tidak bisa diatur lewat CSS. */
export const useWide = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false)
