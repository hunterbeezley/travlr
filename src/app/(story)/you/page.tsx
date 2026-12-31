import type { Metadata } from 'next'
import YouRedirect from '@/components/account/YouRedirect'
import StoryNav from '@/components/story/StoryNav'

export const metadata: Metadata = { title: 'You | Travlr', robots: { index: false } }

export default function YouPage() {
  return (
    <>
      <StoryNav />
      <YouRedirect />
    </>
  )
}
