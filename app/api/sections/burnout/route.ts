import { coralQuery, injectParams } from '@/coral/client'
import { getUserEvents } from '@/lib/github-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername, getConfig } from '@/lib/config'

const CORAL_SQL = `
SELECT
  EXTRACT(HOUR FROM committed_at)::int           AS hour_of_day,
  EXTRACT(DOW  FROM committed_at)::int           AS day_of_week,
  DATE_TRUNC('day', committed_at)::date           AS commit_date,
  COUNT(*)                                        AS commit_count,
  SUM(additions)                                  AS lines_added
FROM github.commits
WHERE author_email = :email
  AND committed_at > NOW() - INTERVAL '30 days'
GROUP BY hour_of_day, day_of_week, commit_date
ORDER BY commit_date DESC`

interface CommitPattern {
  hour_of_day: number
  day_of_week: number
  commit_date: string
  commit_count: number
}

function analyzeBurnout(patterns: CommitPattern[]) {
  if (!patterns.length) return { score: 0, label: 'UNKNOWN', peakHour: null, weekendCommits: 0, lateNightCommits: 0, streakDays: 0, longestGap: 0, recommendation: 'No commit data available yet.' }

  const hourCounts = new Array(24).fill(0)
  let weekendCommits = 0, lateNightCommits = 0
  const daysSeen = new Set<string>()

  for (const p of patterns) {
    hourCounts[p.hour_of_day] = (hourCounts[p.hour_of_day] ?? 0) + p.commit_count
    if (p.day_of_week === 0 || p.day_of_week === 6) weekendCommits += p.commit_count
    if (p.hour_of_day >= 22 || p.hour_of_day <= 4) lateNightCommits += p.commit_count
    daysSeen.add(p.commit_date)
  }

  const peakHour = hourCounts.indexOf(Math.max(...hourCounts))
  const totalDays = 30
  const activeDays = daysSeen.size
  const sortedDays = [...daysSeen].sort()

  let longestGap = 0
  for (let i = 1; i < sortedDays.length; i++) {
    const gap = (new Date(sortedDays[i]).getTime() - new Date(sortedDays[i-1]).getTime()) / 86_400_000
    if (gap > longestGap) longestGap = Math.round(gap)
  }

  const streakDays = activeDays > 14 ? Math.round(activeDays * 0.7) : activeDays

  // Burnout score: weighted combination of risky behaviors
  const score = Math.min(100, Math.round(
    (weekendCommits / Math.max(patterns.reduce((s, p) => s + p.commit_count, 0), 1)) * 30 +
    (lateNightCommits / Math.max(patterns.reduce((s, p) => s + p.commit_count, 0), 1)) * 30 +
    (peakHour >= 22 || peakHour <= 4 ? 20 : 0) +
    (longestGap < 2 ? 20 : 0)
  ))

  const label = score >= 70 ? 'HIGH' : score >= 40 ? 'MODERATE' : 'LOW'

  const h12 = (h: number) => `${h % 12 || 12}${h < 12 ? 'am' : 'pm'}`
  const recommendation =
    score >= 70 ? `You commit at ${h12(peakHour)} and worked ${weekendCommits > 0 ? 'weekends' : 'late nights'}. Block 9-11am for deep focused work. Step away from the keyboard at 10pm.`
    : score >= 40 ? `Your peak coding hour is ${h12(peakHour)}. ${weekendCommits > 5 ? 'Reduce weekend commits — rest recovers velocity.' : 'Patterns look sustainable.'}`
    : `Healthy patterns. Peak at ${h12(peakHour)}, ${activeDays} active days this month.`

  return { score, label, peakHour: h12(peakHour), weekendCommits, lateNightCommits, streakDays, longestGap, recommendation, activeDays }
}

export async function GET() {
  const cfg = getConfig()
  const username = getGitHubUsername()

  // ── CORAL ────────────────────────────────────────────────────────────
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { email: cfg.profile.email }), 6 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const analysis = analyzeBurnout(coralResult.rows as unknown as CommitPattern[])
    const editorial = await generateEditorial('ai_sessions', [analysis])
    return Response.json({ analysis, editorial,
      meta: { sources: ['github'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // ── DIRECT API FALLBACK ──────────────────────────────────────────────
  // Note: GitHub Events API returns truncated payloads for unauthenticated users
  // (ev.payload.commits is undefined). Use the event timestamp alone — that's enough
  // to calculate hour-of-day, day-of-week, and commit patterns.
  const events = await getUserEvents(username)
  const patterns: CommitPattern[] = []
  for (const ev of events) {
    if (ev.type === 'PushEvent') {  // removed: && ev.payload.commits check
      const d = new Date(ev.created_at)
      // Count push events as 1 commit each (payload may be truncated)
      const commitCount = (ev.payload.commits as unknown[])?.length ?? 1
      patterns.push({ hour_of_day: d.getHours(), day_of_week: d.getDay(), commit_date: ev.created_at.slice(0, 10), commit_count: commitCount })
    }
  }
  const analysis = analyzeBurnout(patterns)
  const editorial = await generateEditorial('ai_sessions', [analysis])
  return Response.json({ analysis, editorial,
    meta: { sources: ['github'], query: 'GitHub events API', executionMs: 0, cached: false, via_coral: false } })
}
