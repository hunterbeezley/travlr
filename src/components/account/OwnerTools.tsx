'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import ProfileEditor from './ProfileEditor'
import styles from './Account.module.css'

const ACCOUNT_LINKS = [
  { href: '/write', label: 'Your stories', note: 'Drafts and published' },
  { href: '/saved', label: 'Saved', note: 'Stories you kept for later' },
  { href: '/friends', label: 'People you follow', note: 'And who follows you' },
  { href: '/settings', label: 'Settings', note: 'Privacy, download your data, delete your account' },
]

/**
 * Your own writer page doubles as "You": the same page readers see, plus a
 * way to write, edit your profile and reach your account. Shown only to the
 * page's owner, once sign-in is known.
 */
export default function OwnerTools({ ownerId }: { ownerId: string }) {
  const router = useRouter()
  const { user } = useAuth()
  const sheetRef = useRef<HTMLDialogElement>(null)
  const [isOpen, setIsOpen] = useState(false)
  const [signOutError, setSignOutError] = useState('')

  if (user?.id !== ownerId) return null

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) {
      logger.error('Failed to sign out:', error.message)
      setSignOutError("You're still signed in. Check your connection and try again.")
      return
    }
    router.push('/')
  }

  return (
    <>
      <Link className={styles.write} href="/write">Write a story</Link>
      <button
        type="button"
        className={styles.secondary}
        aria-haspopup="dialog"
        onClick={() => {
          setIsOpen(true)
          sheetRef.current?.showModal()
        }}
      >
        Profile and account
      </button>

      <dialog
        ref={sheetRef}
        className={styles.sheet}
        aria-labelledby="account-heading"
        onClose={() => setIsOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        {isOpen && (
          <div className={styles.content}>
            <div className={styles.header}>
              <h2 id="account-heading">Profile and account</h2>
              <button type="button" className={styles.quiet} onClick={() => sheetRef.current?.close()}>
                Close
              </button>
            </div>
            <ProfileEditor />
            <nav aria-label="Account">
              <ul className={styles.links}>
                {ACCOUNT_LINKS.map(item => (
                  <li key={item.href}>
                    <Link href={item.href}>
                      <span>{item.label}</span>
                      <small>{item.note}</small>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <button type="button" className={styles.signOut} onClick={signOut}>Sign out</button>
            {signOutError && <p role="alert" className={styles.error}>{signOutError}</p>}
          </div>
        )}
      </dialog>
    </>
  )
}
