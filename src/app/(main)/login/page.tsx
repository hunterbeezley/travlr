'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Auth from '@/components/Auth'
import { useAuth } from '@/hooks/useAuth'

// Only known pages, so a link can't send someone to another site
const NEXT_PAGES = ['/write', '/saved']

export default function LoginPage() {
  const router = useRouter()
  const { user } = useAuth()

  useEffect(() => {
    if (!user) return
    const next = new URLSearchParams(window.location.search).get('next')
    router.replace(next && NEXT_PAGES.includes(next) ? next : '/map')
  }, [user, router])

  return (
    <main style={{ maxWidth: '464px', margin: '0 auto', padding: '2rem' }}>
      <h1 style={{ marginBottom: '2rem', textAlign: 'center' }}>
        <Link href="/map" style={{ color: 'inherit', textDecoration: 'none' }}>Travlr</Link>
      </h1>
      <Auth />
      {/* Stories are open to everyone */}
      <p style={{ textAlign: 'center', padding: '1.5rem 0' }}>
        Just visiting? <Link href="/city/portland">Browse Portland stories</Link>
      </p>
    </main>
  )
}
