import type { Metadata, Viewport } from 'next'
import ConsentBanner from '@/components/ConsentBanner'
import PasswordLinkRedirect from '@/components/PasswordLinkRedirect'
import PWARegister from '@/components/PWARegister'
import VisitCounter from '@/components/VisitCounter'
import { SITE_URL } from '@/lib/siteUrl'
import { fontVariables } from '@/styles/fonts'
import '@/styles/theme.css'
import './story-base.css'

// The same app as the main layout: installable, with the same consent notice.
// Kept as its own root layout because globals.css stops the story map sticking.
export const metadata: Metadata = {
  metadataBase: SITE_URL,
  applicationName: 'Travlr',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: 'Travlr' },
  icons: {
    icon: [
      { url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121314' },
  ],
}

export default function StoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>
        <PasswordLinkRedirect />
        <PWARegister />
        {children}
        <ConsentBanner />
        <VisitCounter />
      </body>
    </html>
  )
}
