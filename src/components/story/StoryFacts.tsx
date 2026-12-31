import { getChapterAnchor, getCreatorPath, getStoryPath } from '@/lib/stories/links'
import type { Story } from '@/lib/stories/types'
import { SITE_URL } from '@/lib/siteUrl'

const SCHEMA = 'https://schema.org'

/**
 * Tells search engines who wrote the story and which places are in it, in
 * order. Written as schema.org attributes and not a JSON script, so React
 * escapes what the author typed. Coordinates are left out because Google
 * limits how they can be republished.
 */
export default function StoryFacts({ story }: { story: Story }) {
  const url = new URL(getStoryPath(story.author.username, story.slug), SITE_URL).href
  const authorUrl = new URL(getCreatorPath(story.author.username), SITE_URL).href
  const image = story.cover ?? story.chapters.flatMap(chapter => chapter.images)[0]

  return (
    <div hidden itemScope itemType={`${SCHEMA}/Article`}>
      <link itemProp="url" href={url} />
      <meta itemProp="headline" content={story.title} />
      {story.intro && <meta itemProp="description" content={story.intro} />}
      {image && <link itemProp="image" href={image.src} />}
      {story.publishedAt && <meta itemProp="datePublished" content={story.publishedAt} />}
      {story.updatedAt && <meta itemProp="dateModified" content={story.updatedAt} />}
      <div itemProp="author" itemScope itemType={`${SCHEMA}/Person`}>
        <meta itemProp="name" content={story.author.name} />
        <link itemProp="url" href={authorUrl} />
      </div>
      {story.chapters.length > 0 && (
        <div itemProp="mainEntity" itemScope itemType={`${SCHEMA}/ItemList`}>
          <meta itemProp="numberOfItems" content={String(story.chapters.length)} />
          {story.chapters.map((chapter, index) => (
            <div key={chapter.id} itemProp="itemListElement" itemScope itemType={`${SCHEMA}/ListItem`}>
              <meta itemProp="position" content={String(index + 1)} />
              <div itemProp="item" itemScope itemType={`${SCHEMA}/Place`}>
                <meta itemProp="name" content={chapter.placeName} />
                <link itemProp="url" href={`${url}#${getChapterAnchor(chapter.id)}`} />
                <div itemProp="address" itemScope itemType={`${SCHEMA}/PostalAddress`}>
                  <meta itemProp="addressLocality" content={story.city} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
