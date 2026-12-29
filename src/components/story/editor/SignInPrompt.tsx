import styles from './Editor.module.css'

/** `next` is the page to come back to after signing in */
export default function SignInPrompt({ next = '/write' }: { next?: string }) {
  return (
    <main className={styles.page}>
      <h1>Sign in to write</h1>
      <p>Stories are saved to your Travlr account. Sign in and we&apos;ll bring you back here.</p>
      {/* A plain link: the main app has its own root layout */}
      <a className={styles.primary} href={`/login?next=${encodeURIComponent(next)}`}>Go to sign in</a>
    </main>
  )
}
