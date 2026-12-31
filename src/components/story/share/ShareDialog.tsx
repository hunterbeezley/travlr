'use client'

import { useState, type RefObject } from 'react'
import { countAction } from '@/lib/analytics'
import SharePicture from './SharePicture'
import styles from './Share.module.css'

interface ShareDialogProps {
  dialogRef: RefObject<HTMLDialogElement | null>
  isOpen: boolean
  title: string
  path: string
  onClose: () => void
}

export default function ShareDialog({ dialogRef, isOpen, title, path, onClose }: ShareDialogProps) {
  const [message, setMessage] = useState('')

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setMessage('Link copied')
      countAction('Shared', { method: 'copy' })
    } catch {
      setMessage('Copy the link from your address bar instead')
    }
  }

  const sendLink = async () => {
    try {
      await navigator.share({ title, url: `${window.location.origin}${path}` })
      countAction('Shared', { method: 'link' })
    } catch (error) {
      // Closing the share sheet is not a failure
      if (error instanceof DOMException && error.name === 'AbortError') return
      await copyLink()
    }
  }

  const handleClose = () => {
    setMessage('')
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label="Share"
      onClose={handleClose}
      onClick={event => {
        // The dialog itself is only hit outside its contents
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
    >
      {isOpen && (
        <div className={styles.content}>
          <div className={styles.header}>
            <h2>Share</h2>
            <button type="button" className={styles.quiet} onClick={() => dialogRef.current?.close()}>
              Close
            </button>
          </div>
          {/* The quick way first; the picture for Instagram takes a moment to make */}
          <div className={styles.links}>
            {typeof navigator.share === 'function' && (
              <button type="button" className={styles.secondary} onClick={sendLink}>Send link</button>
            )}
            <button type="button" className={styles.secondary} onClick={copyLink}>Copy link</button>
            <span role="status">{message}</span>
          </div>
          <SharePicture path={path} />
        </div>
      )}
    </dialog>
  )
}
