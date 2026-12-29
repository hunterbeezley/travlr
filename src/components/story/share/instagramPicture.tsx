import 'server-only'
import { ImageResponse } from 'next/og'
import { SITE_HOST } from '@/lib/siteUrl'
import { getCreatorPath } from '@/lib/stories/links'
import { INK, LINE, loadFonts, loadPhoto, SOFT, STOP, toJpeg, withoutEmoji, Wordmark } from './drawing'
import type { PictureShape } from './shapes'

const WIDTH = 1080
const PADDING = 72

// Instagram covers the top and bottom of a story with its own controls. The
// room at the bottom also leaves space for a Link sticker.
const LAYOUTS = {
  story: { height: 1920, photoHeight: 860, top: 270, bottom: 400, maxItems: 5 },
  post: { height: 1350, photoHeight: 700, top: PADDING, bottom: 64, maxItems: 3 },
}
// With no photo there's room for more of the list
const EXTRA_ITEMS = 3

interface InstagramPictureProps {
  shape: PictureShape
  title: string
  byline: string
  /** Places in a story, or a writer's stories */
  items: string[]
  /** Places are drawn as numbered stops on a route, like the story itself */
  numbered?: boolean
  photoUrl?: string | null
  username: string
}

function getTitleSize(title: string, hasPhoto: boolean): number {
  if (title.length > 50) return hasPhoto ? 64 : 84
  if (title.length > 24) return hasPhoto ? 80 : 108
  return hasPhoto ? 96 : 128
}

const oneLine = { display: 'block', lineClamp: 1 } as const

/** A numbered stop, and the dashed leg of the route down to the next one */
function Stop({ number, size, isLast }: { number: number; size: number; isLast: boolean }) {
  const circle = Math.round(size * 1.25)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: circle }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: circle,
          height: circle,
          borderRadius: circle,
          background: STOP,
          color: '#ffffff',
          fontFamily: 'Newsreader',
          fontSize: Math.round(size * 0.72),
        }}
      >
        {String(number)}
      </div>
      {!isLast && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 6 }}>
          {[0, 1].map(dash => (
            <div key={dash} style={{ width: 3, height: Math.round(size * 0.22), background: STOP }} />
          ))}
        </div>
      )}
    </div>
  )
}

export async function createInstagramPicture(props: InstagramPictureProps) {
  const { shape, byline, username, numbered = false } = props
  const layout = LAYOUTS[shape]
  const [fonts, photo] = await Promise.all([
    loadFonts(),
    props.photoUrl ? loadPhoto(props.photoUrl, WIDTH, layout.photoHeight) : null,
  ])

  const title = withoutEmoji(props.title) || 'Travlr'
  const names = props.items.map(withoutEmoji).filter(Boolean)
  const maxItems = layout.maxItems + (photo ? 0 : EXTRA_ITEMS)
  // "And 1 more" would take the line that one could have had
  const shown = names.length > maxItems ? names.slice(0, maxItems - 1) : names
  const hiddenCount = names.length - shown.length
  const itemSize = photo ? 36 : 44

  const image = new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          height: '100%',
          background: '#ffffff',
          color: INK,
          fontFamily: 'Instrument Sans',
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- drawn into a picture, not a page */}
        {photo && <img src={photo} alt="" width={WIDTH} height={layout.photoHeight} />}
        <div
          style={{
            display: 'flex',
            flex: 1,
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: `${photo ? 48 : layout.top}px ${PADDING}px ${layout.bottom}px`,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div
              style={{
                display: 'block',
                fontFamily: 'Newsreader',
                fontSize: getTitleSize(title, photo !== null),
                letterSpacing: '-0.025em',
                lineClamp: photo ? 2 : 4,
                lineHeight: 1.04,
                textWrap: title.length > 50 ? 'wrap' : 'balance',
                wordBreak: 'break-word',
              }}
            >
              {title}
            </div>
            <div style={{ ...oneLine, marginTop: 18, color: SOFT, fontSize: 34 }}>
              {withoutEmoji(byline)}
            </div>
            {shown.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: numbered ? 0 : photo ? 8 : 18,
                  marginTop: photo ? 26 : 44,
                  paddingTop: photo ? 24 : 40,
                  borderTop: `2px solid ${LINE}`,
                  fontSize: itemSize,
                }}
              >
                {shown.map((name, index) =>
                  numbered ? (
                    <div key={index} style={{ display: 'flex', gap: 24 }}>
                      <Stop number={index + 1} size={itemSize} isLast={index === shown.length - 1 && hiddenCount === 0} />
                      <div style={{ ...oneLine, paddingTop: Math.round(itemSize * 0.08) }}>{name}</div>
                    </div>
                  ) : (
                    <div key={index} style={oneLine}>{name}</div>
                  )
                )}
                {hiddenCount > 0 && (
                  <div style={{ color: numbered ? STOP : SOFT, paddingLeft: numbered ? Math.round(itemSize * 1.25) + 24 : 0 }}>
                    {`and ${hiddenCount} more`}
                  </div>
                )}
              </div>
            )}
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Wordmark size={48} />
            <div style={{ color: SOFT, fontSize: 28 }}>
              {`${SITE_HOST}${decodeURIComponent(getCreatorPath(username))}`}
            </div>
          </div>
        </div>
      </div>
    ),
    { width: WIDTH, height: layout.height, fonts }
  )

  // Kept briefly, so a writer who fixes a typo doesn't share the old picture
  return toJpeg(image, 90, 'public, max-age=60, s-maxage=60')
}
