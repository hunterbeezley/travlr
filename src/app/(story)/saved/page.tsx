import type { Metadata } from 'next'
import StoryNav from '@/components/story/StoryNav'
import styles from '@/components/story/city/City.module.css'
import SavedList from '@/components/story/saved/SavedList'

export const metadata: Metadata = { title: 'Saved stories | Travlr', robots: { index: false } }

export default function SavedPage() {
  return (
    <>
      <StoryNav />
      <main className={styles.page}>
        <header className={styles.header}>
          <h1>Saved</h1>
        </header>
        <SavedList />
      </main>
    </>
  )
}
