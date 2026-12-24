import type { Metadata, Viewport } from 'next'
import { Plus_Jakarta_Sans } from 'next/font/google'
import { Toaster } from 'sonner'
import { ServiceWorker } from '@/components/service-worker'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta' })

export const metadata: Metadata = {
  title: { default: 'Student Budget Planner', template: '%s · Student Budget Planner' },
  description: 'Tahu uangmu cukup sampai kapan, sebelum habis.',
  appleWebApp: { capable: true, title: 'Budget Planner', statusBarStyle: 'default' },
}
export const viewport: Viewport = { themeColor: '#f4f1e8', viewportFit: 'cover' }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <body className="font-sans">
        <div className="mx-auto min-h-dvh max-w-[480px] bg-bg sm:shadow-[0_0_60px_rgb(47_82_65/0.08)] lg:has-[[data-wide]]:max-w-none lg:has-[[data-wide]]:shadow-none print:max-w-none print:shadow-none">{children}</div>
        <Toaster position="bottom-center" expand offset={104} mobileOffset={{ bottom: 104 }} toastOptions={{
          style: { background: '#1f3b2f', color: '#fdfcf8', border: 'none', borderRadius: 16, fontFamily: 'var(--font-jakarta)' },
          classNames: { description: 'text-[#dde6df]!', actionButton: 'bg-transparent! text-surface! font-bold! min-h-11! px-3!' },
        }} />
        <ServiceWorker />
      </body>
    </html>
  )
}
