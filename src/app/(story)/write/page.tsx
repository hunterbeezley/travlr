import type { Metadata } from 'next'
import StoryList from '@/components/story/editor/StoryList'

export const metadata: Metadata = { title: 'Your stories | Travlr', robots: { index: false } }

export default function WritePage() {
  return <StoryList />
}
