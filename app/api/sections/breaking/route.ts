import { coralQuery, injectParams } from '@/coral/client'
import { searchHN, topStoriesHN } from '@/lib/hn-api'
import { generateEditorial } from '@/lib/groq'
import { getTopicsPattern } from '@/lib/config'

// Primary: runs through Coral (hackernews source)
const CORAL_SQL = `
SELECT title, url, points, num_comments, author, created_at,
  objectID AS hn_id,
  CASE WHEN points > 300 THEN 'ESTABLISHED'
       WHEN points > 100 THEN 'RISING'
       ELSE                   'BREAKING' END AS window_status
FROM hackernews.stories
WHERE (title ILIKE :t1 OR title ILIKE :t2 OR title ILIKE :t3)
  AND created_at > NOW() - INTERVAL '48 hours'
ORDER BY points DESC
LIMIT 8`

export async function GET() {
  const topics = getTopicsPattern()
  const [t1, t2, t3] = topics.map(t => `%${t}%`)

  // ── CORAL ───────────────────────────────────────────────────────────
  const coralResult = await coralQuery(
    injectParams(CORAL_SQL, { t1: t1 ?? '%ai%', t2: t2 ?? '%typescript%', t3: t3 ?? '%open-source%' }),
    2 * 60 * 60
  )
  if (!coralResult.error && coralResult.rows.length > 0) {
    const editorial = await generateEditorial('breaking', coralResult.rows.slice(0, 3))
    return Response.json({ rows: coralResult.rows, editorial,
      meta: { sources: ['hackernews'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // ── DIRECT API FALLBACK ─────────────────────────────────────────────
  const topicQuery = topics.slice(0, 3).join(' OR ')
  let stories = await searchHN(topicQuery, { minPoints: 20, maxAgeHours: 48, limit: 12 })
  const seen = new Set<string>()
  stories = stories.filter(s => { if (seen.has(s.objectID)) return false; seen.add(s.objectID); return true })
  if (stories.length < 3) { const top = await topStoriesHN(8); stories = [...stories, ...top.filter(s => !seen.has(s.objectID))].slice(0, 8) }
  const rows = stories.slice(0, 7).map(s => ({
    title: s.title, url: s.url ?? `https://news.ycombinator.com/item?id=${s.objectID}`,
    points: s.points, num_comments: s.num_comments, created_at: s.created_at,
    author: s.author, hn_id: s.objectID,
    window_status: s.points > 300 ? 'ESTABLISHED' : s.points > 100 ? 'RISING' : 'BREAKING',
  }))
  const editorial = await generateEditorial('breaking', rows.slice(0, 3))
  return Response.json({ rows, editorial,
    meta: { sources: ['hackernews'], query: `HN Algolia (Coral not connected): run coral source add --spec ./coral/sources/hackernews.yaml`, executionMs: 0, cached: false, via_coral: false } })
}
