// Preview deployments link to themselves, so shared previews can be checked
// before release. Production uses its public domain.
const host =
  process.env.VERCEL_ENV === 'production'
    ? process.env.VERCEL_PROJECT_PRODUCTION_URL
    : process.env.VERCEL_URL

export const SITE_URL = new URL(host ? `https://${host}` : 'http://localhost:3000')
