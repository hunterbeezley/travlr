import { mayBeSignedIn } from './savedOnDevice'

/** The names the database function accepts */
export type StoryAction = 'view' | 'save' | 'map_tap' | 'share'

const BOTS = /bot|crawl|spider|headless|lighthouse|facebookexternalhit/i

/** Once per story in each browser tab, so refreshing doesn't add up */
function isFirstTime(storyId: string, action: StoryAction): boolean {
  const key = `travlr-counted-${action}-${storyId}`
  if (sessionStorage.getItem(key)) return false
  sessionStorage.setItem(key, '1')
  return true
}

/** Lets the database leave out the author's own visits */
async function getAccessToken(): Promise<string | null> {
  if (!mayBeSignedIn()) return null
  const { supabase } = await import('@/lib/supabase')
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

/** Add to a story's totals. Never throws, as a missed count shouldn't get in anyone's way. */
export async function countStoryAction(storyId: string, action: StoryAction): Promise<void> {
  try {
    if (navigator.webdriver || BOTS.test(navigator.userAgent)) return
    // Set by the notice in ConsentBanner
    if (localStorage.getItem('gdpr_consent') === 'declined') return
    if (!isFirstTime(storyId, action)) return

    const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    const token = await getAccessToken()
    // Sent without the database client, which signed-out readers don't download.
    // keepalive lets it finish when a tap opens the Google Maps app.
    await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/count_story_action`, {
      method: 'POST',
      keepalive: true,
      headers: {
        'Content-Type': 'application/json',
        apikey: key,
        Authorization: `Bearer ${token ?? key}`,
      },
      body: JSON.stringify({ p_story_id: storyId, p_action: action }),
    })
  } catch {
    // Offline, or storage is blocked
  }
}
