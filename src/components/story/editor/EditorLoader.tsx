'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useAuth } from '@/hooks/useAuth'
import type { StoryDraft } from '@/lib/stories/draft'
import { loadDraft } from '@/lib/stories/editorApi'
import SignInPrompt from './SignInPrompt'
import StoryEditor from './StoryEditor'
import styles from './Editor.module.css'

type LoadState = { status: 'loading' | 'missing' | 'failed' } | { status: 'ready'; draft: StoryDraft }

export default function EditorLoader({ storyId }: { storyId: string }) {
  const { user, loading } = useAuth()
  // The user object is replaced on every session refresh. Depending on the
  // id alone keeps a refresh from reloading over unsaved writing.
  const userId = user?.id
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    if (!userId) return
    let isCurrent = true
    loadDraft(storyId, userId)
      .then(draft => {
        if (isCurrent) setState(draft ? { status: 'ready', draft } : { status: 'missing' })
      })
      .catch(() => {
        if (isCurrent) setState({ status: 'failed' })
      })
    return () => {
      isCurrent = false
    }
  }, [storyId, userId])

  if (state.status === 'ready' && userId) {
    return <StoryEditor initialDraft={state.draft} userId={userId} />
  }
  if (!loading && !userId) return <SignInPrompt next={`/write/${storyId}`} />

  return (
    <main className={styles.page}>
      {state.status === 'loading' ? (
        <p>Loading your story…</p>
      ) : (
        <>
          <h1>{state.status === 'missing' ? "We can't find that story" : "Your story didn't load"}</h1>
          <p>
            {state.status === 'missing'
              ? 'It may have been deleted, or it belongs to another account.'
              : 'Check your connection and refresh the page.'}
          </p>
          <Link className={styles.primary} href="/write">Your stories</Link>
        </>
      )}
    </main>
  )
}
