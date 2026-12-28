'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { CheckCircle, WifiOff, RefreshCw } from 'lucide-react'

export default function OfflinePage() {
  const router = useRouter()
  const [isOnline, setIsOnline] = useState(false)

  useEffect(() => {
    // Check if we're back online
    const handleOnline = () => {
      setIsOnline(true)
      setTimeout(() => {
        router.push('/')
      }, 1000)
    }

    window.addEventListener('online', handleOnline)

    // Initial check
    setIsOnline(navigator.onLine)

    return () => {
      window.removeEventListener('online', handleOnline)
    }
  }, [router])

  const handleRetry = () => {
    if (navigator.onLine) {
      router.push('/')
    } else {
      window.location.reload()
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--background)',
      padding: '2rem'
    }}>
      <div style={{
        textAlign: 'center',
        maxWidth: '500px'
      }}>
        {isOnline ? (
          <>
            <CheckCircle size={48} style={{ marginBottom: '1rem', color: 'var(--success)' }} />
            <h1 style={{
              fontSize: '2rem',
              fontWeight: 500,
              marginBottom: '1rem',
              fontFamily: 'var(--font-display)',
              color: 'var(--success)'
            }}>
              Back Online!
            </h1>
            <p style={{
              fontSize: '1rem',
              color: 'var(--muted-foreground)',
              marginBottom: '2rem'
            }}>
              Redirecting you now...
            </p>
          </>
        ) : (
          <>
            <WifiOff size={48} style={{ marginBottom: '1rem', color: 'var(--muted-foreground)' }} />
            <h1 style={{
              fontSize: '2rem',
              fontWeight: 500,
              marginBottom: '1rem',
              fontFamily: 'var(--font-display)'
            }}>
              You're Offline
            </h1>
            <p style={{
              fontSize: '1rem',
              color: 'var(--muted-foreground)',
              marginBottom: '2rem',
              lineHeight: '1.6'
            }}>
              It looks like you've lost your internet connection. Check your network settings and try again.
            </p>

            <button
              onClick={handleRetry}
              style={{
                padding: '1rem 2rem',
                background: 'var(--accent)',
                color: 'var(--accent-foreground)',
                border: 'none',
                borderRadius: 'var(--radius-lg)',
                cursor: 'pointer',
                fontSize: '1rem',
                fontWeight: '600',
                fontFamily: 'var(--font-body)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                transition: 'var(--transition)'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--accent-hover)'
                e.currentTarget.style.transform = 'translateY(-2px)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'var(--accent)'
                e.currentTarget.style.transform = 'translateY(0)'
              }}
            >
              <RefreshCw size={18} /> Try Again
            </button>

            <p style={{
              fontSize: '0.875rem',
              color: 'var(--muted-foreground)',
              marginTop: '2rem'
            }}>
              Some cached content may still be available
            </p>
          </>
        )}
      </div>
    </div>
  )
}
