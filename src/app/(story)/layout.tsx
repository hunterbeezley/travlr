import type { Metadata, Viewport } from 'next'
import { SITE_URL } from '@/lib/siteUrl'
import { fontVariables } from '@/styles/fonts'
import '@/styles/theme.css'
import './story-base.css'

export const metadata: Metadata = {
  metadataBase: SITE_URL,
  applicationName: 'Travlr',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/icon-192.png' },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#121314' },
  ],
}

export default function StoryLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={fontVariables}>
      <body>{children}</body>
    </html>
  )
}
