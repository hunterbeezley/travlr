import { logger } from '@/lib/logger'
import { checkRateLimit, RateLimitConfig } from '@/lib/rate-limit'
import { sanitizeString, validateStringLength } from '@/lib/validation'
import { NextRequest, NextResponse } from 'next/server'

const GITHUB_TOKEN = process.env.GITHUB_TOKEN
const GITHUB_OWNER = process.env.GITHUB_OWNER || 'hunterbeezley'
// No default: messages carry usernames, so they must never reach the public code repository
const GITHUB_REPO = process.env.GITHUB_FEEDBACK_REPO

const GITHUB_HEADERS = {
  'Authorization': `Bearer ${GITHUB_TOKEN}`,
  'Accept': 'application/vnd.github.v3+json',
  'User-Agent': 'Travlr-Feedback-Bot',
}

/** Asks GitHub each time, as a repository can be made public later */
async function isPrivateRepo(repoUrl: string): Promise<boolean> {
  const response = await fetch(repoUrl, { headers: GITHUB_HEADERS, cache: 'no-store' })
  if (!response.ok) {
    logger.error('Could not check the feedback repository:', response.status)
    return false
  }
  const repo = (await response.json()) as { private?: boolean }
  return repo.private === true
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting - 5 feedback submissions per 15 minutes per IP
    const rateLimitResponse = checkRateLimit(request, RateLimitConfig.FEEDBACK)
    if (rateLimitResponse) return rateLimitResponse

    const body = await request.json()
    const { feedback, type, username, currentPage, userAgent } = body

    // Server-side validation
    const feedbackValidation = validateStringLength(feedback, 10, 2000, 'Feedback')
    if (!feedbackValidation.valid) {
      return NextResponse.json(
        { error: feedbackValidation.error },
        { status: 400 }
      )
    }

    // Sanitize inputs to prevent XSS
    const sanitizedFeedback = sanitizeString(feedback)
    const sanitizedUsername = sanitizeString(username)
    const sanitizedCurrentPage = sanitizeString(currentPage)

    // Validate type
    const validTypes = ['bug', 'feature', 'other']
    if (!validTypes.includes(type)) {
      return NextResponse.json(
        { error: 'Invalid feedback type' },
        { status: 400 }
      )
    }

    const repoUrl = `https://api.github.com/repos/${GITHUB_OWNER}/${GITHUB_REPO}`
    if (!GITHUB_TOKEN || !GITHUB_REPO || !(await isPrivateRepo(repoUrl))) {
      logger.error('Feedback needs GITHUB_TOKEN, and GITHUB_FEEDBACK_REPO set to a private repository')
      return NextResponse.json(
        { error: 'Feedback system is not configured' },
        { status: 500 }
      )
    }

    // Determine issue title and labels based on type
    const typeConfig = {
      bug: { emoji: '🐛', label: 'bug', color: 'ef4444' },
      feature: { emoji: '✨', label: 'enhancement', color: '3b82f6' },
      other: { emoji: '💭', label: 'feedback', color: '8b5cf6' }
    }

    const config = typeConfig[type as keyof typeof typeConfig] || typeConfig.other

    const issueTitle = `${config.emoji} [${config.label.toUpperCase()}] ${sanitizedFeedback.slice(0, 60)}${sanitizedFeedback.length > 60 ? '...' : ''}`

    // Create issue body with metadata
    const issueBody = `## User Feedback

${sanitizedFeedback}

---

### Metadata
- **Type**: ${type}
- **Submitted by**: ${sanitizedUsername}
- **Page**: \`${sanitizedCurrentPage}\`
- **User Agent**: \`${userAgent}\`
- **Timestamp**: ${new Date().toISOString()}

---

*This issue was automatically created from user feedback.*`

    // Create GitHub issue
    const response = await fetch(
      `${repoUrl}/issues`,
      {
        method: 'POST',
        headers: {
          ...GITHUB_HEADERS,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: issueTitle,
          body: issueBody,
          labels: [config.label, 'user-feedback']
        })
      }
    )

    if (!response.ok) {
      const errorData = await response.json()
      logger.error('GitHub API error:', errorData)
      throw new Error(`GitHub API returned ${response.status}`)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    logger.error('Error creating GitHub issue:', error)
    return NextResponse.json(
      { error: 'Failed to submit feedback' },
      { status: 500 }
    )
  }
}
