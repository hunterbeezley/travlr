/** A writer's other accounts. The database checks these again: see add-profile-links.sql */

export type Platform = 'instagram' | 'tiktok' | 'youtube'
export type LinkField = Platform | 'website'

/** As stored: handles without the @, and a full address for the website */
export type LinkValues = Record<LinkField, string | null>

export interface ProfileLink {
  label: string
  href: string
}

interface PlatformRules {
  label: string
  host: string
  handle: RegExp
  /** What comes before the handle in an address */
  prefix: '' | '@'
}

export const PLATFORMS: Record<Platform, PlatformRules> = {
  instagram: { label: 'Instagram', host: 'instagram.com', handle: /^[A-Za-z0-9._]{1,30}$/, prefix: '' },
  tiktok: { label: 'TikTok', host: 'tiktok.com', handle: /^[A-Za-z0-9._]{2,24}$/, prefix: '@' },
  youtube: { label: 'YouTube', host: 'youtube.com', handle: /^[A-Za-z0-9._-]{3,30}$/, prefix: '@' },
}

const WEBSITE = /^https:\/\/[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?([/?#]\S*)?$/i
const WEBSITE_LIMIT = 200

/** Null if it isn't an address. URL.canParse is missing on older iPhones. */
function parseAddress(address: string): URL | null {
  try {
    return new URL(address)
  } catch {
    return null
  }
}

const isPlatform = (field: LinkField): field is Platform => field !== 'website'

function isHandle(platform: Platform, value: string): boolean {
  // Dots alone would point somewhere else on the site
  return PLATFORMS[platform].handle.test(value) && /[A-Za-z0-9_]/.test(value)
}

function isWebsite(value: string): boolean {
  return value.length <= WEBSITE_LIMIT && WEBSITE.test(value) && parseAddress(value) !== null
}

function parseHandle(platform: Platform, input: string): string | null {
  const { host, prefix } = PLATFORMS[platform]
  let handle = input.replace(/^@/, '')
  if (input.includes('/')) {
    const url = parseAddress(`https://${input.replace(/^https?:\/\//i, '')}`)
    if (!url) return null
    const parts = url.pathname.split('/').filter(Boolean)
    // One part only, or a link to a single post would pass as a handle
    if (url.hostname.replace(/^(www|m)\./, '') !== host || parts.length !== 1) return null
    if (!parts[0].startsWith(prefix)) return null
    handle = parts[0].slice(prefix.length)
  }
  return isHandle(platform, handle) ? handle : null
}

function parseWebsite(input: string): string | null {
  const address = `https://${input.replace(/^https?:\/\//i, '')}`
  return isWebsite(address) ? address : null
}

/** Turn what someone typed or pasted into what's stored, or say what's wrong with it */
export function parseLink(field: LinkField, input: string): { value: string | null } | { problem: string } {
  const text = input.trim()
  if (!text) return { value: null }
  if (!isPlatform(field)) {
    const value = parseWebsite(text)
    return value ? { value } : { problem: "That website address doesn't look right. Try something like example.com." }
  }
  const value = parseHandle(field, text)
  return value
    ? { value }
    : { problem: `Use your ${PLATFORMS[field].label} handle, like @yourname, or a link to your profile.` }
}

/** Links to show readers. Leaves out anything that isn't valid. */
export function getProfileLinks(values: LinkValues): ProfileLink[] {
  const links: ProfileLink[] = []
  for (const platform of Object.keys(PLATFORMS) as Platform[]) {
    const handle = values[platform]
    if (!handle || !isHandle(platform, handle)) continue
    const { label, host, prefix } = PLATFORMS[platform]
    links.push({ label, href: `https://www.${host}/${prefix}${handle}` })
  }
  const { website } = values
  if (website && isWebsite(website)) {
    links.push({ label: new URL(website).hostname.replace(/^www\./, ''), href: website })
  }
  return links
}
