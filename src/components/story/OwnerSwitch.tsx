'use client'

import type { ReactNode } from 'react'
import { useAuth } from '@/hooks/useAuth'

interface OwnerSwitchProps {
  /** The story's author; null for the sample story, which nobody owns */
  authorId: string | null
  /** Shown to the author instead of what readers see */
  owner: ReactNode
  children: ReactNode
}

/**
 * Story pages are cached for everyone, and sign-in lives in the browser, so
 * whether you wrote this story is only known here. Readers' controls show
 * until then; the author's replace them once their account is known.
 */
export default function OwnerSwitch({ authorId, owner, children }: OwnerSwitchProps) {
  const { user } = useAuth()
  return <>{authorId && user?.id === authorId ? owner : children}</>
}
