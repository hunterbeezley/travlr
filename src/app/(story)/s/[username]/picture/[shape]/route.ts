import { countOf } from '@/components/story/share/drawing'
import { createInstagramPicture } from '@/components/story/share/instagramPicture'
import { isPictureShape } from '@/components/story/share/shapes'
import { getCreator } from '@/lib/stories/creator'

interface RouteContext {
  params: Promise<{ username: string; shape: string }>
}

export async function GET(_request: Request, { params }: RouteContext) {
  const { username, shape } = await params
  const creator = isPictureShape(shape) ? await getCreator(username) : null
  if (!creator || !isPictureShape(shape)) return new Response('Not found', { status: 404 })

  const { name, stories } = creator
  return createInstagramPicture({
    shape,
    title: name,
    byline: stories.length > 0 ? `${countOf(stories.length, 'story', 'stories')} on Travlr` : 'On Travlr',
    items: stories.map(story => story.title),
    photoUrl: stories.find(story => story.image)?.image?.src,
    username: creator.username,
  })
}
