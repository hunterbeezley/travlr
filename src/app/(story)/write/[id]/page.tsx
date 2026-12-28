import type { Metadata } from 'next'
import EditorLoader from '@/components/story/editor/EditorLoader'

export const metadata: Metadata = { title: 'Edit story | Travlr', robots: { index: false } }

interface EditStoryPageProps {
  params: Promise<{ id: string }>
}

export default async function EditStoryPage({ params }: EditStoryPageProps) {
  const { id } = await params
  return <EditorLoader storyId={id} />
}
