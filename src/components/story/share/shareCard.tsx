import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { logger } from '@/lib/logger'

export const CARD_SIZE = { width: 1200, height: 630 }
export const CARD_TYPE = 'image/jpeg'

const PHOTO_WIDTH = 540
const PHOTO_TIMEOUT_MS = 6000
const INK = '#111213'
const SOFT = '#5c6064'
const LINE = '#dfe1e3'

interface ShareCardProps {
  title: string
  /** Who wrote it, or what's there */
  byline: string
  /** Shown when there's no photo to fill the space */
  places?: string[]
  photoUrl?: string | null
}

const loadFont = (file: string) => readFile(join(process.cwd(), 'src/assets/fonts', file))

/** Cropped to its slot. A card without its photo is better than no card. */
async function loadPhoto(url: string): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Photo returned ${response.status}`)
    const photo = await sharp(await response.arrayBuffer())
      .rotate()
      .resize(PHOTO_WIDTH, CARD_SIZE.height, { fit: 'cover' })
      .jpeg({ quality: 88 })
      .toBuffer()
    return `data:image/jpeg;base64,${photo.toString('base64')}`
  } catch (error) {
    logger.error('Share card photo failed:', error)
    return null
  }
}

// Drawing emoji means downloading each one from another site, and the whole
// card fails when that does
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200D\uFE0F\u20E3]/gu
const withoutEmoji = (text: string) => text.replace(EMOJI, '').replace(/\s+/g, ' ').trim()

function getTitleSize(title: string, hasPhoto: boolean): number {
  if (title.length > 50) return hasPhoto ? 54 : 76
  if (title.length > 24) return hasPhoto ? 66 : 92
  return hasPhoto ? 80 : 120
}

/**
 * The picture shown when a link is posted. Always the light theme, since
 * the card can't know how it will be shown.
 */
export async function createShareCard({ title, byline, places = [], photoUrl }: ShareCardProps) {
  const heading = withoutEmoji(title) || 'Travlr'
  const [serif, sans, photo] = await Promise.all([
    loadFont('newsreader-latin-500-normal.woff'),
    loadFont('instrument-sans-latin-500-normal.woff'),
    photoUrl ? loadPhoto(photoUrl) : null,
  ])

  const card = new ImageResponse(
    (
      <div style={{ display: 'flex', width: '100%', height: '100%', background: '#ffffff', color: INK }}>
        <div
          style={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: '52px 56px',
          }}
        >
          <div style={{ display: 'flex', fontFamily: 'Newsreader', fontSize: 44, letterSpacing: '-0.02em' }}>
            Travlr
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'block',
                fontFamily: 'Newsreader',
                fontSize: getTitleSize(heading, photo !== null),
                letterSpacing: '-0.025em',
                lineClamp: 4,
                lineHeight: 1.04,
                // Even lines waste room that a long title needs
                textWrap: heading.length > 50 ? 'wrap' : 'balance',
                wordBreak: 'break-word',
              }}
            >
              {heading}
            </div>
            <div style={{ display: 'block', marginTop: 24, color: SOFT, fontSize: 30, lineClamp: 2 }}>
              {withoutEmoji(byline)}
            </div>
            {!photo && places.length > 0 && (
              <div
                style={{
                  display: 'block',
                  marginTop: 28,
                  paddingTop: 24,
                  borderTop: `2px solid ${LINE}`,
                  fontSize: 30,
                  lineClamp: 2,
                  lineHeight: 1.4,
                }}
              >
                {withoutEmoji(places.join(', '))}
              </div>
            )}
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
        {photo && <img src={photo} alt="" width={PHOTO_WIDTH} height={CARD_SIZE.height} />}
      </div>
    ),
    {
      ...CARD_SIZE,
      fonts: [
        { name: 'Instrument Sans', data: sans, weight: 500 },
        { name: 'Newsreader', data: serif, weight: 500 },
      ],
    }
  )

  // Messaging apps skip large previews, and a PNG of a photo is large
  const jpeg = await sharp(await card.arrayBuffer()).jpeg({ quality: 82 }).toBuffer()
  return new Response(new Uint8Array(jpeg), {
    headers: {
      'Content-Type': CARD_TYPE,
      'Cache-Control': 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400',
    },
  })
}

export const countOf = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`
