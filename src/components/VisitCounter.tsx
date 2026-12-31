'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'
import { getCountedUrl } from '@/lib/analytics'

function prepareEvent(event: BeforeSendEvent): BeforeSendEvent | null {
  try {
    // Set by the notice in ConsentBanner
    if (localStorage.getItem('gdpr_consent') === 'declined') return null
    return { ...event, url: getCountedUrl(event.url) }
  } catch {
    // If the choice can't be read or the address can't be cleaned, count nothing
    return null
  }
}

/** Counts page views without cookies */
export default function VisitCounter() {
  return <Analytics beforeSend={prepareEvent} />
}
