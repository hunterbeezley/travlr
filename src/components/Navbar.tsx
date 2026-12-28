'use client'
import { useRouter, usePathname } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import UserAvatar from '@/components/UserAvatar'
import { supabase } from '@/lib/supabase'
import MobileNav from './MobileNav'
import FeedbackButton from './FeedbackButton'

export default function Navbar() {
  const router = useRouter()
  const pathname = usePathname()
  const { user, profile, loading } = useAuth()

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const isActive = (path: string) => {
    return pathname === path
  }

  return (
    <>
      <nav className="navbar">
        <div className="navbar-content">
          {/* Logo */}
          <div
            className="navbar-brand"
            style={{ cursor: 'pointer' }}
            onClick={() => router.push('/')}
          >
            Travlr
          </div>

          {/* Navigation Menu - Hidden on mobile */}
          <div className="navbar-nav navbar-nav-desktop">
          <button
            onClick={() => router.push('/map')}
            className={`nav-link ${isActive('/map') || isActive('/') ? 'active' : ''}`}
          >
            Map
          </button>

          <button
            onClick={() => router.push('/friends')}
            className={`nav-link ${isActive('/friends') ? 'active' : ''}`}
          >
            Friends
          </button>

          <button onClick={() => router.push('/city/portland')} className="nav-link">
            Portland
          </button>

          <button onClick={() => router.push('/write')} className="nav-link">
            Write
          </button>
        </div>

        {/* Always visible (mobile + desktop) so Feedback has one safe,
            never-colliding home instead of floating over page content */}
        <div className="navbar-actions">
          <FeedbackButton />
          {!loading && !user && (
            <button onClick={() => router.push('/login')} className="btn btn-primary btn-small">
              Sign in
            </button>
          )}
          {!loading && user && (
            <div className="navbar-user">
              <div
                onClick={() => router.push('/profile')}
                style={{ cursor: 'pointer' }}
                title="Go to profile"
              >
                <UserAvatar
                  profileImageUrl={profile?.profile_image}
                  email={user.email || ''}
                  size="medium"
                />
              </div>
              <button
                onClick={handleSignOut}
                className="btn btn-destructive btn-small navbar-logout-desktop"
                title="Sign out"
              >
                Sign out
              </button>
            </div>
          )}
        </div>
        </div>
      </nav>

      {/* Mobile Navigation - Shown on mobile only */}
      {user && <MobileNav />}
    </>
  )
}
