import styles from '@/components/story/Story.module.css'

export default function StoryNotFound() {
  return (
    <main className={styles.message}>
      <h1>We can&apos;t find that story</h1>
      <p>The link may be mistyped, or the author may have taken it down.</p>
      {/* A plain link: the main app has its own root layout */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.button} href="/">Go to Travlr</a>
    </main>
  )
}
