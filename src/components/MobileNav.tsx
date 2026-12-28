'use client'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { BookOpen, Map, PenLine, Users } from 'lucide-react'
import UserAvatar from './UserAvatar'
import { Z_INDEX } from '@/lib/mapUiConstants'

export default function MobileNav() {
  const router = useRouter()
  const pathname = usePathname()
  const { user, profile } = useAuth()

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/'
    }
    return pathname.startsWith(path)
  }

  const navItems = [
    { path: '/city/portland', label: 'Portland stories' },
    { path: '/map', label: 'Map' },
    { path: '/friends', label: 'Friends' },
    { path: '/write', label: 'Write' },
    { path: '/profile', label: 'Profile' }
  ]

  const renderIcon = (path: string, active: boolean) => {
    const props = { size: 22, strokeWidth: active ? 2.5 : 2 }
    switch (path) {
      case '/city/portland': return <BookOpen {...props} />
      case '/map': return <Map {...props} />
      case '/friends': return <Users {...props} />
      case '/write': return <PenLine {...props} />
      case '/profile': return (
        <div style={{
          borderRadius: '50%',
          border: active ? '2px solid var(--accent)' : '2px solid transparent',
          transition: 'all 0.2s ease',
          pointerEvents: 'none'
        }}>
          <UserAvatar
            profileImageUrl={profile?.profile_image}
            email={user?.email || ''}
            size="tiny"
          />
        </div>
      )
      default: return null
    }
  }

  return (
    <nav
      className="mobile-nav"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: 'var(--card)',
        borderTop: '1px solid var(--border)',
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'center',
        padding: '0.75rem 0',
        zIndex: Z_INDEX.mobileNav,
        paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom))'
      }}>
      {navItems.map((item, index) => {
        const active = isActive(item.path)

        return (
          <button
            key={item.path}
            onClick={() => router.push(item.path)}
            aria-label={item.label}
            data-nav-path={item.path}
            data-nav-index={index}
            type="button"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '0.75rem',
              background: 'transparent',
              border: 'none',
              borderRadius: 'var(--radius-pill)',
              cursor: 'pointer',
              color: active ? 'var(--accent)' : 'var(--muted-foreground)',
              transition: 'all 0.2s ease',
              minWidth: '48px',
              minHeight: '48px',
              touchAction: 'manipulation',
              WebkitTapHighlightColor: 'transparent'
            }}
          >
            {renderIcon(item.path, active)}
          </button>
        )
      })}
    </nav>
  )
}
