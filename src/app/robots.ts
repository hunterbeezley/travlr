import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/siteUrl'

// Private pages aren't listed here: they ask not to be indexed themselves,
// and a crawler has to be able to open a page to see that
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: new URL('/sitemap.xml', SITE_URL).href,
  }
}
