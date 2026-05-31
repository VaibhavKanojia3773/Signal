import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos, daysSince } from '@/lib/github-api'
import { searchHN } from '@/lib/hn-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername } from '@/lib/config'

const CORAL_SQL = `
WITH abandoned AS (
  SELECT name, description, pushed_at, stargazers_count, language, html_url,
    DATEDIFF('day', pushed_at, NOW()) AS days_abandoned
  FROM github.repositories
  WHERE owner = :username AND DATEDIFF('day', pushed_at, NOW()) > 90
  ORDER BY days_abandoned ASC LIMIT 6
),
signals AS (
  SELECT title, points FROM hackernews.stories
  WHERE created_at > NOW() - INTERVAL '7 days' AND points > 20
)
SELECT a.name, a.description, a.days_abandoned, a.stargazers_count, a.language, a.html_url,
  COUNT(DISTINCT s.title) AS hn_mentions_this_week,
  MAX(s.points)           AS top_signal_score,
  FIRST_VALUE(s.title) OVER (PARTITION BY a.name ORDER BY s.points DESC) AS top_signal_title,
  LEAST(100, COUNT(DISTINCT s.title)*10 + a.stargazers_count*2) AS revival_score
FROM abandoned a
LEFT JOIN signals s
  ON s.title ILIKE '%' || SPLIT_PART(LOWER(COALESCE(a.description, a.name)), ' ', 1) || '%'
  OR s.title ILIKE '%' || a.name || '%'
GROUP BY a.name, a.description, a.days_abandoned, a.stargazers_count, a.language, a.html_url
ORDER BY revival_score DESC`

export async function GET() {
  const username = getGitHubUsername()

  // ── CORAL ────────────────────────────────────────────────────────────
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { username }), 24 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const editorial = await generateEditorial('graveyard', coralResult.rows.slice(0, 2))
    return Response.json({ rows: coralResult.rows, editorial,
      meta: { sources: ['github', 'hackernews'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // ── DIRECT API FALLBACK ──────────────────────────────────────────────
  const repos = await getUserRepos(username)
  const dormant = repos.filter(r => !r.archived && daysSince(r.pushed_at) > 90)
    .sort((a, b) => daysSince(a.pushed_at) - daysSince(b.pushed_at)).slice(0, 6)
  const rows: Record<string, unknown>[] = []
  for (const repo of dormant) {
    const signals = await searchHN(repo.name.split('-')[0], { minPoints: 20, maxAgeHours: 168, limit: 3 })
    rows.push({ name: repo.name, description: repo.description ?? 'No description',
      days_abandoned: daysSince(repo.pushed_at), stargazers_count: repo.stargazers_count,
      language: repo.language, html_url: repo.html_url, hn_mentions_this_week: signals.length,
      top_signal_title: signals[0]?.title ?? null,
      revival_score: Math.round(Math.min(100, signals.reduce((s, x) => s + Math.min(x.points/10, 10), 0) + repo.stargazers_count * 2)) })
  }
  const editorial = await generateEditorial('graveyard', rows.slice(0, 2))
  return Response.json({ rows, editorial,
    meta: { sources: ['github', 'hackernews'], query: 'Direct APIs (Coral not connected)', executionMs: 0, cached: false, via_coral: false } })
}
