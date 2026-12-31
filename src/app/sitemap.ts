import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/siteUrl'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import { getCreatorPath, getStoryPath } from '@/lib/stories/links'
import { getStoryAddresses } from '@/lib/stories/sitemap'

export const revalidate = 3600

const toUrl = (path: string) => new URL(path, SITE_URL).href

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const stories = await getStoryAddresses()

  // A writer's page changes whenever one of their stories does
  const writers = new Map<string, string>()
  for (const { username, updatedAt } of stories) {
    const latest = writers.get(username)
    if (!latest || new Date(updatedAt) > new Date(latest)) writers.set(username, updatedAt)
  }

  return [
    { url: toUrl('/') },
    { url: toUrl(`/city/${LAUNCH_CITY.slug}`) },
    { url: toUrl('/map') },
    ...stories.map(story => ({
      url: toUrl(getStoryPath(story.username, story.slug)),
      lastModified: story.updatedAt,
    })),
    ...[...writers].map(([username, lastModified]) => ({
      url: toUrl(getCreatorPath(username)),
      lastModified,
    })),
  ]
}
