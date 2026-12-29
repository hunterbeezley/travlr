'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/hooks/useAuth'
import { getCreatorPath } from '@/lib/stories/links'
import SignInPrompt from '@/components/story/editor/SignInPrompt'
import UsernameStep from '@/components/story/editor/UsernameStep'
import styles from '@/components/story/editor/Editor.module.css'

/**
 * "You" is your own writer page. This sends you there, or first asks for the
 * username the page lives at.
 */
export default function YouRedirect() {
  const router = useRouter()
  const { user, profile, loading } = useAuth()
  const username = profile?.username

  useEffect(() => {
    if (username) router.replace(getCreatorPath(username))
  }, [username, router])

  if (!loading && !user) {
    return <SignInPrompt next="/you" heading="Sign in to see your page" />
  }

  if (user && profile && !username) {
    return (
      <main className={styles.page}>
        <h1>Your page</h1>
        <p>Readers find your stories, and follow you, at an address with your username.</p>
        <UsernameStep
          userId={user.id}
          heading="Pick a username"
          onDone={chosen => router.replace(getCreatorPath(chosen))}
        />
      </main>
    )
  }

  return (
    <main className={styles.page} aria-busy="true">
      <p>Opening your page…</p>
    </main>
  )
}
