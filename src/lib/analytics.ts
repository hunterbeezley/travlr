import { track } from '@vercel/analytics'

/** Everything we count besides page views. The page it happened on is included. */
export type AnalyticsAction =
  | 'Story saved'
  | 'Google Maps opened'
  | 'Shared'
  | 'Followed'
  | 'Story published'

export type ShareMethod = 'link' | 'copy' | 'picture'

export function countAction(action: AnalyticsAction, details?: { method: ShareMethod }) {
  try {
    track(action, details)
  } catch {
    // Counting must never get in the way of what someone is doing
  }
}

/**
 * The address to record, without anything private. Sign-in links carry tokens
 * after ? and #, and a draft's address would identify it. Campaign tags stay,
 * as Instagram and TikTok often don't say where a visitor came from.
 */
export function getCountedUrl(address: string): string {
  const url = new URL(address)
  const tags = [...url.searchParams].filter(([name]) => /^utm_(source|medium|campaign)$/.test(name))
  url.search = new URLSearchParams(tags).toString()
  url.hash = ''
  url.pathname = url.pathname.replace(/^\/write\/[^/]+/, '/write/draft')
  return url.href
}
