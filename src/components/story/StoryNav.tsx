import Link from 'next/link'
import styles from './city/City.module.css'

/** The bar on public pages, which visitors see without an account */
export default function StoryNav() {
  return (
    <nav className={styles.nav} aria-label="Travlr">
      {/* Plain links: the main app has its own root layout */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.brand} href="/">Travlr</a>
      <a href="/map">Map</a>
      <Link href="/saved">Saved</Link>
      <Link href="/write">Write</Link>
    </nav>
  )
}
