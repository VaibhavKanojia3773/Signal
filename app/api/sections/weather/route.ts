import { coralQuery, injectParams } from '@/coral/client'
import { searchHN } from '@/lib/hn-api'
import { generateEditorial } from '@/lib/groq'
import { getTopicsPattern } from '@/lib/config'

const CORAL_SQL = `
SELECT :keyword AS keyword,
  COUNT(*) AS total_mentions,
  SUM(CASE WHEN LOWER(title) LIKE '%great%' OR LOWER(title) LIKE '%launch%' OR LOWER(title) LIKE '%released%' OR LOWER(title) LIKE '%ship%' THEN 1 ELSE 0 END) AS positive,
  SUM(CASE WHEN LOWER(title) LIKE '%bug%' OR LOWER(title) LIKE '%broken%' OR LOWER(title) LIKE '%deprecated%' OR LOWER(title) LIKE '%vuln%' THEN 1 ELSE 0 END) AS negative,
  CASE
    WHEN SUM(CASE WHEN LOWER(title) LIKE '%great%' OR LOWER(title) LIKE '%launch%' THEN 1 ELSE 0 END) >
         SUM(CASE WHEN LOWER(title) LIKE '%bug%'   OR LOWER(title) LIKE '%broken%' THEN 1 ELSE 0 END) * 2 THEN '☀️ Sunny'
    WHEN SUM(CASE WHEN LOWER(title) LIKE '%bug%'   OR LOWER(title) LIKE '%broken%' THEN 1 ELSE 0 END) >
         SUM(CASE WHEN LOWER(title) LIKE '%great%' OR LOWER(title) LIKE '%launch%' THEN 1 ELSE 0 END) * 2 THEN '⛈️ Stormy'
    WHEN COUNT(*) > 8 THEN '🌤️ Active'
    ELSE '🌫️ Quiet'
  END AS weather,
  MAX(title) AS top_story,
  MAX(points) AS top_points
FROM hackernews.recent
WHERE created_at > NOW() - INTERVAL '48 hours'
  AND (title ILIKE :kw_pattern OR story_text ILIKE :kw_pattern)`

function sentimentFallback(titles: string[]) {
  const pos = ['great','launch','released','new','fast','ship','finally']
  const neg = ['bug','broken','deprecated','dead','security','vulnerability']
  let positive = 0, negative = 0
  for (const t of titles) { const l = t.toLowerCase()
    if (pos.some(w => l.includes(w))) positive++
    if (neg.some(w => l.includes(w))) negative++
  }
  return { positive, negative, weather: positive > negative*2 ? '☀️ Sunny' : negative > positive*2 ? '⛈️ Stormy' : titles.length > 5 ? '🌤️ Active' : '🌫️ Quiet' }
}

export async function GET() {
  const topics = getTopicsPattern().slice(0, 5)
  const weatherRows: Record<string, unknown>[] = []
  let viaCoral = false

  for (const kw of topics) {
    const coralRow = await coralQuery(injectParams(CORAL_SQL, { keyword: kw, kw_pattern: `%${kw}%` }), 6 * 60 * 60)
    if (!coralRow.error && coralRow.rows[0] && (coralRow.rows[0].total_mentions as number) > 0) {
      weatherRows.push(coralRow.rows[0]); viaCoral = true
    } else {
      const stories = await searchHN(kw, { maxAgeHours: 48, limit: 15 })
      if (!stories.length) continue
      const { positive, negative, weather } = sentimentFallback(stories.map(s => s.title))
      weatherRows.push({ keyword: kw, total_mentions: stories.length, positive, negative, weather, top_story: stories[0]?.title ?? '', top_points: stories[0]?.points ?? 0 })
    }
  }

  const allStories = await searchHN('', { maxAgeHours: 24, limit: 50 })
  const wc: Record<string, number> = {}
  const stop = new Set(['about','which','their','there','would','could','should','these','other','after','first','years','people','using','where','being','since','while','every','still','those','with','from','have','this','that','they','will','more','also'])
  for (const s of allStories) for (const w of s.title.toLowerCase().split(/\W+/)) if (w.length > 5 && !stop.has(w)) wc[w] = (wc[w] ?? 0) + 1
  const wordOfDay = Object.entries(wc).sort((a, b) => b[1] - a[1])[0]

  const editorial = await generateEditorial('weather', weatherRows)
  return Response.json({
    weather: { rows: weatherRows, meta: { sources: ['hackernews'], query: viaCoral ? 'hackernews.recent via Coral SQL' : 'HN Algolia direct', executionMs: 0, cached: false, via_coral: viaCoral } },
    word: { rows: wordOfDay ? [{ word: wordOfDay[0], mentions: wordOfDay[1] }] : [], meta: { sources: ['hackernews'], query: 'HN word frequency', executionMs: 0, cached: false } },
    editorial,
  })
}
