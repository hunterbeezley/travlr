import type { Metadata } from 'next'
import Link from 'next/link'
import SetPassword from '@/components/auth/SetPassword'

export const metadata: Metadata = {
  title: 'Set your password | Travlr',
  robots: { index: false },
}

export default function SetPasswordPage() {
  return (
    <main style={{ maxWidth: '464px', margin: '0 auto', padding: '2rem' }}>
      <p style={{ marginBottom: '2rem', textAlign: 'center', fontSize: '1.5rem' }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Travlr</Link>
      </p>
      <SetPassword />
    </main>
  )
}
