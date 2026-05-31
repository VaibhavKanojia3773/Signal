// GitHub Contribution Heatmap — commit activity for the last 52 weeks
import { getUserEvents, ghHeaders } from '@/lib/github-api'
import { getGitHubUsername } from '@/lib/config'

interface DayData {
  date: string // YYYY-MM-DD
  count: number
  level: 0 | 1 | 2 | 3 | 4 // 0=none, 1-4=intensity
}

function getLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count === 0) return 0
  if (count <= 2) return 1
  if (count <= 5) return 2
  if (count <= 9) return 3
  return 4
}

async function getContributions(username: string): Promise<Record<string, number>> {
  // Try the GitHub contributions calendar (unofficial JSON endpoint via 3rd party)
  // Fallback: use events API for last 90 days
  try {
    const res = await fetch(
      `https://github-contributions-api.jogruber.de/v4/${username}?y=last`,
      { next: { revalidate: 3600 } }
    )
    if (res.ok) {
      const data = await res.json() as { contributions: Array<{ date: string; count: number }> }
      const map: Record<string, number> = {}
      for (const c of data.contributions ?? []) {
        map[c.date] = c.count
      }
      return map
    }
  } catch { /* fall through */ }

  // Fallback: build from GitHub events (last 90 days only)
  const events = await getUserEvents(username)
  const map: Record<string, number> = {}
  for (const ev of events) {
    if (ev.type === 'PushEvent') {
      const date = ev.created_at.slice(0, 10)
      map[date] = (map[date] ?? 0) + 1
    }
  }
  return map
}

export async function GET() {
  const username = getGitHubUsername()
  const contribMap = await getContributions(username)

  // Build 52 weeks × 7 days grid ending today
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  // Start from 52 weeks ago, aligned to Sunday
  const start = new Date(today)
  start.setDate(today.getDate() - 7 * 52)
  // Align to Sunday
  start.setDate(start.getDate() - start.getDay())

  const weeks: DayData[][] = []
  let current = new Date(start)

  while (current <= today) {
    const week: DayData[] = []
    for (let d = 0; d < 7; d++) {
      const dateStr = current.toISOString().slice(0, 10)
      const count = contribMap[dateStr] ?? 0
      week.push({ date: dateStr, count, level: getLevel(count) })
      current.setDate(current.getDate() + 1)
    }
    weeks.push(week)
  }

  // Stats
  const allCounts = Object.values(contribMap)
  const totalContribs = allCounts.reduce((s, n) => s + n, 0)
  const maxDay = Math.max(0, ...allCounts)
  const activeDays = allCounts.filter(n => n > 0).length

  // Current streak
  let streak = 0
  const check = new Date(today)
  while (true) {
    const ds = check.toISOString().slice(0, 10)
    if ((contribMap[ds] ?? 0) > 0) { streak++; check.setDate(check.getDate() - 1) }
    else break
  }

  return Response.json({
    weeks,
    stats: { totalContribs, maxDay, activeDays, streak, daysTracked: weeks.length * 7 },
    meta: { sources: ['github'], query: `github-contributions-api.jogruber.de/${username} (fallback: events)` },
  })
}
