'use client'

import { useEffect, useState } from 'react'
import { logger } from '@/lib/logger'
import { DatabaseService } from '@/lib/database'
import styles from './ConsentBanner.module.css'

function getSessionId(): string {
  let sessionId = localStorage.getItem('session_id')
  if (!sessionId) {
    sessionId = `session_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`
    localStorage.setItem('session_id', sessionId)
  }
  return sessionId
}

/** A single line along the bottom. It shouldn't hide the first page anyone sees. */
export default function ConsentBanner() {
  const [isShown, setIsShown] = useState(false)
  const [isBusy, setIsBusy] = useState(false)

  useEffect(() => {
    if (!localStorage.getItem('gdpr_consent')) setIsShown(true)
  }, [])

  const handleConsent = async (consented: boolean) => {
    setIsBusy(true)
    try {
      await DatabaseService.recordConsent('data_collection', consented, getSessionId())
    } catch (error) {
      // Kept on the device either way, so the banner doesn't come back
      logger.warn('Could not record consent in the database:', error)
    }
    localStorage.setItem('gdpr_consent', consented ? 'accepted' : 'declined')
    localStorage.setItem('gdpr_consent_date', new Date().toISOString())
    setIsShown(false)
    setIsBusy(false)
  }

  if (!isShown) return null

  return (
    <section className={styles.banner} aria-label="Cookies">
      <p>
        Travlr uses essential cookies and counts visits. By continuing, you agree to our{' '}
        <a href="/privacy">Privacy Policy</a>.
      </p>
      <div className={styles.buttons}>
        <button type="button" className={styles.quiet} disabled={isBusy} onClick={() => handleConsent(false)}>
          Decline
        </button>
        <button type="button" className={styles.accept} disabled={isBusy} onClick={() => handleConsent(true)}>
          Accept
        </button>
      </div>
    </section>
  )
}
