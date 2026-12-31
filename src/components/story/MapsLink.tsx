'use client'

import type { ReactNode } from 'react'
import { countAction } from '@/lib/analytics'
import { countStoryAction } from '@/lib/stories/countStory'

interface MapsLinkProps {
  href: string
  className?: string
  /** The story to count this for, if it's in one */
  storyId?: string
  children: ReactNode
}

export default function MapsLink({ href, className, storyId, children }: MapsLinkProps) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => {
        countAction('Google Maps opened')
        if (storyId) void countStoryAction(storyId, 'map_tap')
      }}
    >
      {children}
    </a>
  )
}
