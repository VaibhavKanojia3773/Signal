import { coralQuery } from '@/coral/client'
import { getUserRepos, getUserEvents, daysSince } from '@/lib/github-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername } from '@/lib/config'

export async function GET() {
  const username = getGitHubUsername()
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10)
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)

  // Coral SQL with date string comparison (DATEDIFF not supported in coral v0.4.1)
  const CORAL_SQL = [
    "SELECT name AS planned_task, full_name, pushed_at AS last_push, language, stargazers_count, description,",
    `  CASE WHEN pushed_at > '${weekAgo}' THEN 'SHIPPED'`,
    `       WHEN pushed_at > '${monthAgo}' THEN 'IN_PROGRESS'`,
    "       ELSE 'PLANNED_NOT_BUILT' END AS reality_check",
    "FROM github.user_repos",
    `WHERE full_name LIKE '${username}/%'`,
    "  AND archived = false",
    "ORDER BY pushed_at DESC LIMIT 8",
  ].join('\n')

  const coralResult = await coralQuery(CORAL_SQL, 7 * 24 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const rows = coralResult.rows.map(r => ({
      planned_task: r.planned_task,
      description: r.description ?? '',
      last_push: r.last_push,
      language: r.language,
      stars: r.stargazers_count,
      reality_check: r.reality_check,
      days_since_push: daysSince(String(r.last_push)),
    }))
    const editorial = await generateEditorial('mirror', rows)
    return Response.json({ rows, editorial,
      meta: { sources: ['github'], query: CORAL_SQL, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // Fallback
  const [repos, events] = await Promise.all([getUserRepos(username), getUserEvents(username)])
  const activeRepos = new Set<string>()
  for (const ev of events) if (ev.type === 'PushEvent') activeRepos.add(ev.repo.name.split('/')[1])
  const order = { PLANNED_NOT_BUILT: 0, IN_PROGRESS: 1, SHIPPED: 2 }
  const rows = repos
    .filter(r => !r.archived && daysSince(r.pushed_at) < 60).slice(0, 8)
    .map(r => {
      const daysAgo = daysSince(r.pushed_at), wasActive = activeRepos.has(r.name)
      return {
        planned_task: r.name, description: r.description ?? '', days_since_push: daysAgo,
        language: r.language, stars: r.stargazers_count,
        reality_check: wasActive ? 'SHIPPED' : daysAgo < 14 ? 'IN_PROGRESS' : 'PLANNED_NOT_BUILT',
      }
    })
    .sort((a, b) => (order[a.reality_check as keyof typeof order] ?? 0) - (order[b.reality_check as keyof typeof order] ?? 0))
  const editorial = await generateEditorial('mirror', rows)
  return Response.json({ rows, editorial,
    meta: { sources: ['github'], query: 'Direct GitHub API', executionMs: 0, cached: false, via_coral: false } })
}
