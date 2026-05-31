import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos, daysSince } from '@/lib/github-api'
import { topStoriesHN } from '@/lib/hn-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername } from '@/lib/config'

// THE CROWN JEWEL: github × hackernews cross-source JOIN — impossible without Coral
const CORAL_SQL = `
WITH my_repos AS (
  SELECT name, description, pushed_at, stargazers_count, language
  FROM github.repositories
  WHERE owner = :username
  ORDER BY pushed_at DESC
  LIMIT 20
),
hot_stories AS (
  SELECT title, url, points, num_comments, objectID AS hn_id, created_at
  FROM hackernews.stories
  WHERE created_at > NOW() - INTERVAL '72 hours'
    AND points > 50
  ORDER BY points DESC
  LIMIT 40
)
SELECT
  r.name        AS your_repo,
  s.title       AS world_happening,
  s.url,
  s.hn_id,
  s.points      AS signal_strength,
  s.num_comments,
  DATEDIFF('day', r.pushed_at, NOW()) AS months_since_you_touched_it,
  r.description,
  r.language
FROM my_repos r
JOIN hot_stories s
  ON s.title ILIKE '%' || SPLIT_PART(r.name, '-', 1) || '%'
  OR (r.description IS NOT NULL AND s.title ILIKE '%' || SPLIT_PART(LOWER(r.description), ' ', 1) || '%')
  OR (r.language IS NOT NULL AND s.title ILIKE '%' || r.language || '%')
ORDER BY s.points DESC
LIMIT 3`

export async function GET() {
  const username = getGitHubUsername()

  // ── CORAL cross-source JOIN ─────────────────────────────────────────
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { username }), 24 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const editorial = await generateEditorial('serendipity', coralResult.rows)
    return Response.json({ rows: coralResult.rows, editorial,
      meta: { sources: ['github', 'hackernews'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // ── DIRECT API FALLBACK ─────────────────────────────────────────────
  const { getUserRepos: getRepos } = await import('@/lib/github-api')
  const { topStoriesHN: topHN } = await import('@/lib/hn-api')
  const [repos, stories] = await Promise.all([getRepos(username), topHN(30)])
  const matches: Record<string, unknown>[] = []
  for (const story of stories) {
    const sw = story.title.toLowerCase().split(/\W+/).filter((w: string) => w.length > 4)
    for (const repo of repos) {
      const rw = [...repo.name.split(/[-_]/), ...(repo.description ?? '').split(/\s+/), ...(repo.topics ?? []), repo.language ?? '']
        .map((w: string) => w.toLowerCase()).filter((w: string) => w.length > 3)
      const overlap = sw.filter((w: string) => rw.some((rw2: string) => rw2.includes(w) || w.includes(rw2)))
      if (overlap.length > 0) matches.push({
        your_repo: repo.name, world_happening: story.title,
        url: story.url ?? `https://news.ycombinator.com/item?id=${story.objectID}`,
        hn_id: story.objectID, signal_strength: story.points, num_comments: story.num_comments,
        months_since_you_touched_it: daysSince(repo.pushed_at), description: repo.description ?? '',
      })
    }
  }
  const rows = matches.sort((a, b) => (b.signal_strength as number) - (a.signal_strength as number))
    .filter((m, i, arr) => arr.findIndex(x => x.your_repo === m.your_repo) === i).slice(0, 3)
  const editorial = await generateEditorial('serendipity', rows)
  return Response.json({ rows, editorial,
    meta: { sources: ['github', 'hackernews'], query: 'Direct APIs (Coral not connected — connect both sources for SQL JOIN)', executionMs: 0, cached: false, via_coral: false } })
}
