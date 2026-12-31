'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CircleUser } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import UserAvatar from '@/components/UserAvatar'
import FeedbackButton from '@/components/FeedbackButton'
import { getCreatorPath } from '@/lib/stories/links'
import { isAccountPage, NAV_ITEMS } from './navItems'
import styles from './SiteNav.module.css'

/**
 * The one nav for the whole app: a bar along the top, plus a labelled tab
 * bar along the bottom on phones. Plain <Link>s throughout; Next reloads
 * the page by itself when a link crosses into the other root layout.
 */
export default function SiteNav() {
  const pathname = usePathname() ?? '/'
  const { user, profile, loading } = useAuth()
  // "You" is your own writer page, once you have a username to have one at
  const youHref = profile?.username ? getCreatorPath(profile.username) : '/you'
  const onAccount = isAccountPage(pathname) || decodeURIComponent(pathname) === decodeURIComponent(youHref)
  const isCurrent = (matches: (path: string) => boolean) => !onAccount && matches(pathname)
  const loginHref = `/login?next=${encodeURIComponent(pathname)}`

  const account = user ? (
    <Link
      className={styles.account}
      href={youHref}
      aria-current={onAccount ? 'page' : undefined}
    >
      <UserAvatar profileImageUrl={profile?.profile_image} email={user.email || ''} size="tiny" />
      <span>You</span>
    </Link>
  ) : (
    <Link className={styles.signIn} href={loginHref}>Sign in</Link>
  )

  return (
    <>
      <header className={styles.bar}>
        <Link className={styles.brand} href="/">Travlr</Link>
        <nav className={styles.links} aria-label="Main">
          {NAV_ITEMS.map(item => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isCurrent(item.matches) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className={styles.end}>
          <FeedbackButton className={styles.feedback} />
          {/* Held back until sign-in is known, so the bar doesn't flicker */}
          {!loading && <div className={styles.accountWide}>{account}</div>}
        </div>
      </header>

      <nav className={styles.tabs} aria-label="Main">
        {NAV_ITEMS.map(({ href, label, icon: Icon, matches }) => {
          const current = isCurrent(matches)
          return (
            <Link key={href} href={href} aria-current={current ? 'page' : undefined}>
              <Icon size={22} strokeWidth={current ? 2.4 : 1.8} aria-hidden />
              <span>{label}</span>
            </Link>
          )
        })}
        {user ? (
          <Link href={youHref} aria-current={onAccount ? 'page' : undefined}>
            <UserAvatar profileImageUrl={profile?.profile_image} email={user.email || ''} size="tiny" />
            <span>You</span>
          </Link>
        ) : (
          // While sign-in is still unknown, "You" holds the place; /you sorts it out
          <Link href={loading ? '/you' : loginHref}>
            <CircleUser size={22} strokeWidth={1.8} aria-hidden />
            <span>{loading ? 'You' : 'Sign in'}</span>
          </Link>
        )}
      </nav>
    </>
  )
}
