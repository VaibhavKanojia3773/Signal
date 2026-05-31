// Stack Overflow Bridge — GitHub issues × Stack Overflow questions
// New source spec: stackoverflow.yaml
import { coralQuery, injectParams } from '@/coral/client'
import { getGitHubUsername } from '@/lib/config'
import { ghHeaders } from '@/lib/github-api'

const CORAL_SQL = [
  "SELECT",
  "  g.title AS your_issue, g.html_url AS issue_url,",
  "  g.state, g.created_at AS issue_opened,",
  "  s.title AS so_title, s.link AS so_url,",
  "  s.score AS so_score, s.answer_count,",
  "  s.is_answered",
  "FROM github.issues g",
  "JOIN stackoverflow.questions s",
  "  ON s.title ILIKE '%' || SPLIT_PART(LOWER(g.title), ' ', 1) || '%'",
  "  OR s.title ILIKE '%' || SPLIT_PART(LOWER(g.title), ' ', 2) || '%'",
  "WHERE g.state = 'open' AND g.assignee = :username",
  "ORDER BY s.score DESC LIMIT 8",
].join('\n')

interface GHIssue {
  number: number
  title: string
  html_url: string
  state: string
  created_at: string
  labels: Array<{ name: string }>
  body: string | null
}

interface SOQuestion {
  question_id: number
  title: string
  link: string
  score: number
  answer_count: number
  is_answered: boolean
  tags: string[]
}

async function getOpenIssues(username: string): Promise<GHIssue[]> {
  try {
    const res = await fetch(
      `https://api.github.com/search/issues?q=assignee:${username}+state:open&per_page=10`,
      { headers: ghHeaders() as HeadersInit }
    )
    if (!res.ok) return []
    const data = await res.json() as { items: GHIssue[] }
    return data.items ?? []
  } catch { return [] }
}

async function searchStackOverflow(query: string): Promise<SOQuestion | null> {
  try {
    const encoded = encodeURIComponent(query.slice(0, 100))
    const res = await fetch(
      `https://api.stackexchange.com/2.3/search/advanced?q=${encoded}&site=stackoverflow&sort=votes&pagesize=3&filter=default`,
      { headers: { 'Accept-Encoding': 'gzip' } }
    )
    if (!res.ok) return null
    const data = await res.json() as { items: SOQuestion[] }
    const top = data.items?.[0]
    return top ?? null
  } catch { return null }
}

export async function GET() {
  const username = getGitHubUsername()

  // Try Coral first (GitHub issues × SO questions)
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { username }), 6 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    return Response.json({ rows: coralResult.rows,
      meta: { sources: ['github', 'stackoverflow'], query: coralResult.query, via_coral: true } })
  }

  // Direct API fallback
  const issues = await getOpenIssues(username)
  const rows = []

  for (const issue of issues.slice(0, 6)) {
    const soResult = await searchStackOverflow(issue.title)
    rows.push({
      your_issue: issue.title,
      issue_url: issue.html_url,
      issue_opened: issue.created_at,
      labels: issue.labels.map(l => l.name),
      so_title: soResult?.title ?? null,
      so_url: soResult?.link ?? `https://stackoverflow.com/search?q=${encodeURIComponent(issue.title)}`,
      so_score: soResult?.score ?? 0,
      answer_count: soResult?.answer_count ?? 0,
      is_answered: soResult?.is_answered ?? false,
      so_tags: soResult?.tags ?? [],
      has_answer: (soResult?.answer_count ?? 0) > 0,
    })
  }

  // If no assigned issues, show common questions about user's stack
  if (rows.length === 0) {
    const mockQueries = ['TypeScript strict mode error', 'React hooks useState async', 'Python machine learning numpy array']
    for (const q of mockQueries) {
      const soResult = await searchStackOverflow(q)
      if (soResult) rows.push({
        your_issue: q, issue_url: null, issue_opened: null, labels: [],
        so_title: soResult.title, so_url: soResult.link,
        so_score: soResult.score, answer_count: soResult.answer_count,
        is_answered: soResult.is_answered, so_tags: soResult.tags,
        has_answer: soResult.answer_count > 0,
      })
    }
  }

  return Response.json({ rows,
    meta: { sources: ['github', 'stackoverflow'], query: 'GitHub Issues API + Stack Exchange API v2.3', via_coral: false } })
}
