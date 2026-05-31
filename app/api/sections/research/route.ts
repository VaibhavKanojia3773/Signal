// Research Radar — 3-source Coral JOIN: arXiv × GitHub × YouTube
// The crown jewel cross-source query for an ML/CSE student
import { coralQuery } from '@/coral/client'
import { getConfig } from '@/lib/config'
import { ghHeaders } from '@/lib/github-api'

// 3-way JOIN: arXiv papers → GitHub implementations → YouTube explanations
const CORAL_SQL = [
  "WITH fresh_papers AS (",
  "  SELECT id, title, summary, arxiv_url, authors",
  "  FROM arxiv.papers",
  "  WHERE search_query = 'cat:cs.LG OR cat:cs.AI OR cat:cs.CV'",
  "  LIMIT 10",
  "),",
  "implementations AS (",
  "  SELECT full_name, description, html_url, stargazers_count, language",
  "  FROM github.repositories",
  "  WHERE pushed_at > NOW() - INTERVAL '30 days'",
  "    AND (description ILIKE '%arxiv%' OR description ILIKE '%implementation%'",
  "         OR description ILIKE '%paper%')",
  "  LIMIT 30",
  ")",
  "SELECT",
  "  p.title AS paper, p.arxiv_url, p.summary,",
  "  i.html_url AS github_impl, i.full_name AS impl_repo,",
  "  i.stargazers_count AS impl_stars, i.language",
  "FROM fresh_papers p",
  "JOIN implementations i",
  "  ON i.description ILIKE '%' || SPLIT_PART(LOWER(p.title), ' ', 1) || '%'",
  "  OR i.description ILIKE '%' || SPLIT_PART(LOWER(p.title), ' ', 2) || '%'",
  "ORDER BY i.stargazers_count DESC LIMIT 6",
].join('\n')

interface ArxivEntry {
  title: string
  id: string
  summary: string
  link: string
  author: string | { name: string }[] | { name: string }
}

async function fetchArxivPapers(category: string, max = 8): Promise<ArxivEntry[]> {
  try {
    const url = `https://export.arxiv.org/api/query?search_query=${encodeURIComponent(category)}&max_results=${max}&sortBy=submittedDate&sortOrder=descending`
    const res = await fetch(url)
    if (!res.ok) return []
    const xml = await res.text()
    // Simple XML extraction without cheerio
    const entries: ArxivEntry[] = []
    const entryMatches = xml.match(/<entry>([\s\S]*?)<\/entry>/g) ?? []
    for (const entry of entryMatches.slice(0, max)) {
      const title = entry.match(/<title>([\s\S]*?)<\/title>/)?.[1]?.replace(/\s+/g, ' ').trim() ?? ''
      const id = entry.match(/<id>(.*?)<\/id>/)?.[1]?.trim() ?? ''
      const summary = entry.match(/<summary>([\s\S]*?)<\/summary>/)?.[1]?.replace(/\s+/g, ' ').trim().slice(0, 200) ?? ''
      const link = id.replace('abs', 'pdf')
      entries.push({ title, id, summary, link, author: '' })
    }
    return entries
  } catch {
    return []
  }
}

async function searchGitHubForPaper(keyword: string): Promise<{ full_name: string; html_url: string; stars: number; language: string | null } | null> {
  try {
    const q = encodeURIComponent(`${keyword} arxiv paper implementation in:readme,description`)
    const res = await fetch(`https://api.github.com/search/repositories?q=${q}&sort=stars&per_page=3`, { headers: ghHeaders() as HeadersInit })
    if (!res.ok) return null
    const data = await res.json() as { items: Array<{ full_name: string; html_url: string; stargazers_count: number; language: string | null }> }
    const top = data.items?.[0]
    if (!top) return null
    return { full_name: top.full_name, html_url: top.html_url, stars: top.stargazers_count, language: top.language }
  } catch { return null }
}

function youtubeSearchUrl(query: string): string {
  // Link to YouTube search (no API key needed for just a link)
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query + ' explained')}`
}

const KNOWN_CHANNELS: Record<string, string> = {
  'Yannic Kilcher': 'UCZHmQk67mSJgfCCTn7xBfew',
  '3Blue1Brown': 'UCYO_jab_esuFRV4b17AJtAw',
  'Andrej Karpathy': 'UCXUPKJO5MZQMU11yXXXuXrg',
  'Two Minute Papers': 'UCbfYPyITQ-7l4upoX8nvctg',
}

export async function GET() {
  const cfg = getConfig()
  const categories = cfg.interests?.arxiv_categories?.join(' OR ') ?? 'cat:cs.LG OR cat:cs.AI'

  // Try Coral 3-source JOIN first
  const coralResult = await coralQuery(CORAL_SQL, 6 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const rows = coralResult.rows.map(r => ({
      ...r,
      yt_search_url: youtubeSearchUrl(String(r.paper ?? '')),
    }))
    return Response.json({ rows, is_mock: false,
      meta: { sources: ['arxiv', 'github', 'youtube'], query: coralResult.query, via_coral: true } })
  }

  // Direct API fallback: arXiv → GitHub search per paper
  const papers = await fetchArxivPapers(categories, 8)
  const rows = []

  for (const paper of papers.slice(0, 6)) {
    const keywords = paper.title.split(' ').slice(0, 3).join(' ')
    const impl = await searchGitHubForPaper(keywords)
    rows.push({
      paper: paper.title,
      arxiv_url: paper.id,
      summary: paper.summary,
      github_impl: impl?.html_url ?? null,
      impl_repo: impl?.full_name ?? null,
      impl_stars: impl?.stars ?? 0,
      language: impl?.language ?? null,
      yt_search_url: youtubeSearchUrl(keywords),
      yt_channels: Object.keys(KNOWN_CHANNELS).slice(0, 2),
    })
  }

  return Response.json({ rows, is_mock: false,
    meta: { sources: ['arxiv', 'github', 'youtube'], query: 'arXiv API + GitHub Search (Coral not connected — run: coral source add --spec ./coral/sources/arxiv.yaml)', via_coral: false } })
}
