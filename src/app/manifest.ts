import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Student Budget Planner', short_name: 'Budget Planner', description: 'Tahu uangmu cukup sampai kapan, sebelum habis.',
    lang: 'id', start_url: '/', id: '/', display: 'standalone', orientation: 'portrait', background_color: '#f4f1e8', theme_color: '#f4f1e8',
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
    shortcuts: [{ name: 'Catat pengeluaran', url: '/?catat=1' }, { name: 'Simulasi beli', url: '/simulasi' }],
  }
}
