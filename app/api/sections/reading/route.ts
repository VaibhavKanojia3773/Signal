// The Reading Queue — personalized reading list from arXiv × Dev.to × HackerNews
import { searchHN } from '@/lib/hn-api'
import { getConfig, getTopicsPattern } from '@/lib/config'

interface ReadItem {
  source: 'arxiv' | 'devto' | 'hn'
  title: string
  url: string
  author?: string
  read_minutes: number
  tags: string[]
  reason: string
}

async function fetchArxivPaper(category: string): Promise<ReadItem | null> {
  try {
    const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(category)}&max_results=3&sortBy=submittedDate&sortOrder=descending`
    const res = await fetch(url)
    if (!res.ok) return null
    const xml = await res.text()
    const entries = xml.match(/<entry>([\s\S]*?)<\/entry>/g) ?? []
    const entry = entries[0]
    if (!entry) return null
    const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/\s+/g, ' ').trim() ?? ''
    const id = entry.match(/<id>(.*?)<\/id>/)?.[1]?.trim() ?? ''
    const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.replace(/\s+/g, ' ').trim() ?? ''
    const wordCount = summary.split(' ').length + title.split(' ').length * 3
    return {
      source: 'arxiv',
      title,
      url: id,
      author: 'arXiv',
      read_minutes: Math.max(8, Math.round(wordCount / 200)),
      tags: [category.split(':')[1] ?? category],
      reason: 'Latest paper in your research area',
    }
  } catch { return null }
}

async function fetchDevToArticle(tag: string): Promise<ReadItem | null> {
  try {
    const res = await fetch(`https://dev.to/api/articles?tag=${tag}&per_page=5&top=3`)
    if (!res.ok) return null
    const articles = await res.json() as Array<{
      title: string; url: string; reading_time_minutes: number
      tag_list: string[]; user: { name: string }; public_reactions_count: number
    }>
    const top = articles.sort((a, b) => b.public_reactions_count - a.public_reactions_count)[0]
    if (!top) return null
    return {
      source: 'devto',
      title: top.title,
      url: top.url,
      author: top.user.name,
      read_minutes: top.reading_time_minutes || 5,
      tags: top.tag_list.slice(0, 3),
      reason: `Top article for #${tag} this week`,
    }
  } catch { return null }
}

async function fetchHNThread(topic: string): Promise<ReadItem | null> {
  const stories = await searchHN(topic, { minPoints: 150, maxAgeHours: 72, limit: 5 })
  const top = stories[0]
  if (!top) return null
  return {
    source: 'hn',
    title: top.title,
    url: top.url ?? `https://news.ycombinator.com/item?id=${top.objectID}`,
    author: top.author,
    read_minutes: Math.max(2, Math.min(10, Math.round(top.num_comments / 30))),
    tags: [topic],
    reason: `${top.points} points — high-signal discussion`,
  }
}

export async function GET() {
  const cfg = getConfig()
  const topics = getTopicsPattern()
  const arxivCats = cfg.interests?.arxiv_categories ?? ['cs.LG', 'cs.AI']

  const [arxivItem, devto1, devto2, hn1, hn2] = await Promise.all([
    fetchArxivPaper(arxivCats[0] ?? 'cat:cs.LG'),
    fetchDevToArticle(topics[0] ?? 'machinelearning'),
    fetchDevToArticle(topics[1] ?? 'typescript'),
    fetchHNThread(topics[0] ?? 'machine learning'),
    fetchHNThread(topics[2] ?? 'open source'),
  ])

  const items: ReadItem[] = [arxivItem, devto1, devto2, hn1, hn2]
    .filter((x): x is ReadItem => x !== null)

  const totalMinutes = items.reduce((s, i) => s + i.read_minutes, 0)

  return Response.json({
    items,
    total_minutes: totalMinutes,
    count: items.length,
    meta: { sources: ['arxiv', 'devto', 'hackernews'], query: 'arXiv + Dev.to + HN personalized queue' },
  })
}
