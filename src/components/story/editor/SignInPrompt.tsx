import styles from './Editor.module.css'

interface SignInPromptProps {
  /** The page to come back to after signing in */
  next?: string
  heading?: string
}

export default function SignInPrompt({ next = '/write', heading = 'Sign in to write' }: SignInPromptProps) {
  return (
    <main className={styles.page}>
      <h1>{heading}</h1>
      <p>Stories are saved to your Travlr account. Sign in and we&apos;ll bring you back here.</p>
      {/* A plain link: the main app has its own root layout */}
      <a className={styles.primary} href={`/login?next=${encodeURIComponent(next)}`}>Go to sign in</a>
    </main>
  )
}
