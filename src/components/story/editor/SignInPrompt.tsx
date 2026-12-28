import styles from './Editor.module.css'

export default function SignInPrompt() {
  return (
    <main className={styles.page}>
      <h1>Sign in to write</h1>
      <p>Stories are saved to your Travlr account. Sign in, then tap Write in the menu.</p>
      {/* A plain link: the main app has its own root layout */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.primary} href="/">Go to sign in</a>
    </main>
  )
}
