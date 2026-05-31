// Dev.to Community Pulse — dev articles × HN cross-source
// Real developer writing about exactly what you care about
import { coralQuery } from '@/coral/client'
import { searchHN } from '@/lib/hn-api'
import { getConfig, getTopicsPattern } from '@/lib/config'

const CORAL_SQL = [
  "SELECT d.id, d.title, d.description, d.url, d.reading_time_minutes,",
  "  d.reactions_count, d.comments_count, d.published_at,",
  "  d.user_name, d.tag_list,",
  "  h.points AS hn_points, h.url AS hn_url",
  "FROM devto.articles d",
  "LEFT JOIN hackernews.stories h",
  "  ON h.url = d.url",
  "  OR h.title ILIKE '%' || SPLIT_PART(d.title, ':', 1) || '%'",
  "WHERE d.published_at > NOW() - INTERVAL '3 days'",
  "ORDER BY d.reactions_count DESC LIMIT 10",
].join('\n')

interface DevToArticle {
  id: number
  title: string
  description: string
  url: string
  cover_image: string | null
  reading_time_minutes: number
  public_reactions_count: number
  comments_count: number
  published_at: string
  slug: string
  tag_list: string[]
  user: { name: string; profile_image: string; username: string }
}

async function fetchDevToArticles(tag: string, perPage = 8): Promise<DevToArticle[]> {
  try {
    const res = await fetch(`https://dev.to/api/articles?tag=${tag}&per_page=${perPage}&top=7`)
    if (!res.ok) return []
    return await res.json() as DevToArticle[]
  } catch { return [] }
}

export async function GET() {
  const cfg = getConfig()
  const topics = getTopicsPattern()

  // Try Coral first
  const coralResult = await coralQuery(CORAL_SQL, 2 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    return Response.json({ rows: coralResult.rows, is_mock: false,
      meta: { sources: ['devto', 'hackernews'], query: coralResult.query, via_coral: true } })
  }

  // Direct API: fetch articles for each of user's top topics
  const tagResults = await Promise.all(
    topics.slice(0, 3).map(t => fetchDevToArticles(t.replace(/\s+/g, ''), 6))
  )

  const seen = new Set<number>()
  const allArticles = tagResults.flat().filter(a => {
    if (seen.has(a.id)) return false; seen.add(a.id); return true
  })

  // Sort by reactions, cross with HN
  const sorted = allArticles.sort((a, b) => b.public_reactions_count - a.public_reactions_count).slice(0, 8)

  const hnMentions = await searchHN(topics.slice(0, 2).join(' OR '), { minPoints: 20, maxAgeHours: 72, limit: 15 })

  const rows = sorted.map(a => {
    const hnMatch = hnMentions.find(h => h.url === a.url || h.title.toLowerCase().includes(a.title.slice(0, 20).toLowerCase()))
    return {
      id: a.id,
      title: a.title,
      description: a.description?.slice(0, 150) ?? '',
      url: a.url,
      reading_time: a.reading_time_minutes,
      reactions: a.public_reactions_count,
      comments: a.comments_count,
      published_at: a.published_at,
      author: a.user.name,
      author_username: a.user.username,
      author_avatar: a.user.profile_image,
      tags: a.tag_list.slice(0, 4),
      hn_points: hnMatch?.points ?? 0,
      hn_url: hnMatch ? (hnMatch.url ?? `https://news.ycombinator.com/item?id=${hnMatch.objectID}`) : null,
      cross_platform: hnMatch != null,
    }
  })

  return Response.json({ rows, is_mock: false,
    meta: { sources: ['devto', 'hackernews'], query: `Dev.to API + HN (Coral: coral source add --spec ./coral/sources/devto.yaml)`, via_coral: false } })
}
