import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos, daysSince } from '@/lib/github-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername, getConfig } from '@/lib/config'

// Best case: notion × github cross-source JOIN (needs both sources connected)
const CORAL_SQL = [
  "SELECT n.title AS you_said, n.created_time AS when_you_wrote_it,",
  "  COALESCE(COUNT(DISTINCT g.sha), 0) AS commits_on_topic,",
  "  DATEDIFF('day', n.created_time, NOW()) AS days_since_commitment",
  "FROM notion.pages n",
  "LEFT JOIN github.commits g",
  "  ON g.message ILIKE '%' || SPLIT_PART(LOWER(n.title), ' ', 1) || '%'",
  "  AND g.committed_at > n.created_time AND g.author_email = :email",
  "WHERE n.properties->>'Status' IN ('In Progress', 'Todo')",
  "  AND n.created_time < NOW() - INTERVAL '14 days'",
  "GROUP BY n.title, n.created_time",
  "HAVING COALESCE(COUNT(DISTINCT g.sha), 0) = 0",
  "ORDER BY days_since_commitment DESC LIMIT 5",
].join('\n')

export async function GET() {
  const cfg = getConfig()
  const username = getGitHubUsername()

  // ── CORAL (notion × github JOIN) ─────────────────────────────────────
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { email: cfg.profile.email }), 7 * 24 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const editorial = await generateEditorial('corrections', coralResult.rows)
    return Response.json({
      rows: coralResult.rows, editorial,
      meta: { sources: ['notion', 'github'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true },
    })
  }

  // ── GITHUB FALLBACK ────────────────────────────────────────────────
  const repos = await getUserRepos(username)
  const corrections = repos
    .filter(r => daysSince(r.pushed_at) > 30 && daysSince(r.pushed_at) < 365)
    .sort((a, b) => daysSince(b.pushed_at) - daysSince(a.pushed_at))
    .slice(0, 4)
    .map(r => ({
      you_said: `"Will finish ${r.name}"`,
      when_you_wrote_it: r.created_at,
      commits_on_topic: 0,
      days_since_commitment: daysSince(r.pushed_at),
      repo_name: r.name, description: r.description ?? '', html_url: r.html_url,
    }))
  const editorial = await generateEditorial('corrections', corrections)
  return Response.json({
    rows: corrections, editorial,
    meta: { sources: ['github'], query: 'Direct GitHub API (connect Notion for full commitment tracking)', executionMs: 0, cached: false, via_coral: false },
  })
}
