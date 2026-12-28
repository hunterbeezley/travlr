'use client'

import { useState } from 'react'
import styles from './Story.module.css'

export default function ShareButton({ title }: { title: string }) {
  const [message, setMessage] = useState('')

  const handleShare = async () => {
    const url = window.location.href.split('#')[0]
    try {
      if (navigator.share) {
        await navigator.share({ title, url })
        return
      }
      await navigator.clipboard.writeText(url)
      setMessage('Link copied')
    } catch (error) {
      // Closing the share sheet is not a failure
      if (error instanceof DOMException && error.name === 'AbortError') return
      setMessage('Copy the link from your address bar to share it')
    }
  }

  return (
    <div className={styles.share}>
      <button type="button" className={styles.button} onClick={handleShare}>
        Share
      </button>
      <span role="status" className={styles.small}>{message}</span>
    </div>
  )
}
