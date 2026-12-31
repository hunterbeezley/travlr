'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import SignIn from '@/components/auth/SignIn'
import { useAuth } from '@/hooks/useAuth'

// Only pages on this site, so a link can't send someone somewhere else
const NEXT_PREFIXES = ['/write', '/saved', '/map', '/s/', '/city/', '/profile', '/you', '/settings', '/friends']

function getNextPage(next: string | null): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.includes('\\')) return '/'
  if (next === '/' || NEXT_PREFIXES.some(prefix => next.startsWith(prefix))) return next
  return '/'
}

export default function LoginPage() {
  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    const next = new URLSearchParams(window.location.search).get('next')
    router.replace(getNextPage(next))
  }, [user, router])

  return (
    <main style={{ maxWidth: '464px', margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>Travlr</Link>
      </h1>
      <SignIn />
      {/* Stories are open to everyone */}
      <p style={{ textAlign: 'center', padding: '1.5rem 0' }}>
        Just visiting? <Link href="/city/portland">Browse Portland stories</Link>
      </p>
    </main>
  )
}
