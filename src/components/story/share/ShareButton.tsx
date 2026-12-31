'use client'

import { useRef, useState } from 'react'
import styles from '../Story.module.css'
import ShareDialog from './ShareDialog'

interface ShareButtonProps {
  title: string
  /** Path of the page being shared */
  path: string
  /** The story to count this for, if it's one */
  storyId?: string
}

export default function ShareButton({ title, path, storyId }: ShareButtonProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Pictures are only drawn for people who ask to share
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        className={styles.button}
        aria-haspopup="dialog"
        onClick={() => {
          setIsOpen(true)
          dialogRef.current?.showModal()
        }}
      >
        Share
      </button>
      <ShareDialog
        dialogRef={dialogRef}
        isOpen={isOpen}
        title={title}
        path={path}
        storyId={storyId}
        onClose={() => setIsOpen(false)}
      />
    </>
  )
}
