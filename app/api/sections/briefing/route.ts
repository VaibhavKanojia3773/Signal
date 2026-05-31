import { coralQuery, injectParams } from '@/coral/client'
import { getUserEvents } from '@/lib/github-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername, getConfig } from '@/lib/config'

// SQL built with join to avoid template literal issues in Node-written files
const CORAL_SQL = [
  "SELECT 'commit' AS type, repo_name || ': ' || LEFT(message, 80) AS detail, committed_at AS ts",
  "FROM github.commits WHERE author_email = :email AND committed_at > NOW() - INTERVAL '24 hours'",
  "UNION ALL",
  "SELECT 'issue', repo_name || ' #' || number::text || ': ' || title, created_at",
  "FROM github.issues WHERE assignee = :username AND state = 'open' AND created_at > NOW() - INTERVAL '7 days'",
  "ORDER BY ts DESC LIMIT 10",
].join('\n')

export async function GET() {
  const cfg = getConfig()
  const username = getGitHubUsername()

  // ── CORAL ──────────────────────────────────────────────────────────
  const coralResult = await coralQuery(
    injectParams(CORAL_SQL, { email: cfg.profile.email, username }),
    24 * 60 * 60
  )
  if (!coralResult.error && coralResult.rows.length > 0) {
    const editorial = await generateEditorial('briefing', coralResult.rows)
    return Response.json({
      rows: coralResult.rows, editorial,
      meta: { sources: ['github'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true },
    })
  }

  // ── DIRECT API FALLBACK ─────────────────────────────────────────────
  const events = await getUserEvents(username)
  const rows: Record<string, unknown>[] = []
  for (const ev of events.slice(0, 30)) {
    if (ev.type === 'PushEvent' && ev.payload.commits?.length) {
      for (const c of ev.payload.commits.slice(0, 2))
        rows.push({ type: 'commit', detail: `${ev.repo.name.split('/')[1]}: ${c.message.split('\n')[0].slice(0, 80)}`, ts: ev.created_at })
    } else if (ev.type === 'PullRequestEvent' && ev.payload.pull_request)
      rows.push({ type: 'pr', detail: `PR ${ev.payload.action}: ${ev.payload.pull_request.title.slice(0, 80)}`, ts: ev.created_at })
    else if (ev.type === 'IssuesEvent' && ev.payload.issue)
      rows.push({ type: 'issue', detail: `Issue ${ev.payload.action}: ${ev.payload.issue.title.slice(0, 80)}`, ts: ev.created_at })
    if (rows.length >= 8) break
  }
  const editorial = await generateEditorial('briefing', rows)
  return Response.json({
    rows, editorial,
    meta: { sources: ['github'], query: 'Direct GitHub API (run: coral source add --interactive github)', executionMs: 0, cached: false, via_coral: false },
  })
}
