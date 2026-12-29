import 'server-only'
import { ImageResponse } from 'next/og'
import { INK, LINE, loadFonts, loadPhoto, SOFT, toJpeg, withoutEmoji } from './drawing'

export const CARD_SIZE = { width: 1200, height: 630 }
export const CARD_TYPE = 'image/jpeg'

const PHOTO_WIDTH = 540

interface ShareCardProps {
  title: string
  /** Who wrote it, or what's there */
  byline: string
  /** Shown when there's no photo to fill the space */
  places?: string[]
  photoUrl?: string | null
}

function getTitleSize(title: string, hasPhoto: boolean): number {
  if (title.length > 50) return hasPhoto ? 54 : 76
  if (title.length > 24) return hasPhoto ? 66 : 92
  return hasPhoto ? 80 : 120
}

/** The picture shown when a link is posted */
export async function createShareCard({ title, byline, places = [], photoUrl }: ShareCardProps) {
  const heading = withoutEmoji(title) || 'Travlr'
  const [fonts, photo] = await Promise.all([
    loadFonts(),
    photoUrl ? loadPhoto(photoUrl, PHOTO_WIDTH, CARD_SIZE.height) : null,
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
    { ...CARD_SIZE, fonts }
  )

  return toJpeg(card, 82, 'public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400')
}
