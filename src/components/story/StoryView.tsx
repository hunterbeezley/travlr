'use client'

import { useEffect } from 'react'
import { countStoryAction } from '@/lib/stories/countStory'

/** Counts a view for the author. Shows nothing. */
export default function StoryView({ storyId }: { storyId: string }) {
  useEffect(() => {
    void countStoryAction(storyId, 'view')
  }, [storyId])
  return null
}
