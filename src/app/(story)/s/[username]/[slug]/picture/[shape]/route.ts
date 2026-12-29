import { countOf } from '@/components/story/share/drawing'
import { createInstagramPicture } from '@/components/story/share/instagramPicture'
import { isPictureShape } from '@/components/story/share/shapes'
import { getStoryCard } from '@/lib/stories/city'

interface RouteContext {
  params: Promise<{ username: string; slug: string; shape: string }>
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { username, slug, shape } = await params
  const story = isPictureShape(shape) ? await getStoryCard(username, slug) : null
  if (!story || !isPictureShape(shape)) return new Response('Not found', { status: 404 })

  const count = story.places.length
  return createInstagramPicture({
    shape,
    title: story.title,
    byline: `By ${story.authorName}${count > 0 ? `, ${countOf(count, 'stop', 'stops')} in ${story.city}` : ''}`,
    items: story.places.map(place => place.name),
    numbered: true,
    photoUrl: story.image?.src,
    username: story.username,
  })
}
