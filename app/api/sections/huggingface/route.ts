// HuggingFace Intelligence — trending ML models × arXiv × GitHub
// For an ML/CSE student this is the most relevant section possible
import { coralQuery } from '@/coral/client'
import { getConfig } from '@/lib/config'
import { searchHN } from '@/lib/hn-api'

const CORAL_SQL = [
  "SELECT m.id, m.author, m.downloads, m.likes, m.tags,",
  "  m.last_modified, m.pipeline_tag,",
  "  h.title AS hn_story, h.points AS hn_points",
  "FROM huggingface.models m",
  "LEFT JOIN hackernews.stories h",
  "  ON h.title ILIKE '%' || SPLIT_PART(m.id, '/', 2) || '%'",
  "  AND h.created_at > NOW() - INTERVAL '7 days'",
  "ORDER BY m.downloads DESC LIMIT 8",
].join('\n')

interface HFModel {
  _id: string
  id: string
  author: string
  downloads: number
  likes: number
  tags: string[]
  lastModified: string
  pipeline_tag: string
  private: boolean
}

async function fetchHFModels(params: { sort?: string; limit?: number; filter?: string } = {}): Promise<HFModel[]> {
  const { sort = 'downloads', limit = 12, filter } = params
  const url = new URL('https://huggingface.co/api/models')
  url.searchParams.set('sort', sort)
  url.searchParams.set('limit', String(limit))
  url.searchParams.set('full', 'False')
  if (filter) url.searchParams.set('filter', filter)

  try {
    const res = await fetch(url.toString())
    if (!res.ok) return []
    return await res.json() as HFModel[]
  } catch { return [] }
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`
  return String(n)
}

const PIPELINE_LABELS: Record<string, string> = {
  'text-generation': 'Text Gen', 'text-classification': 'Classification',
  'token-classification': 'NER', 'question-answering': 'Q&A',
  'sentence-similarity': 'Embeddings', 'image-classification': 'Image Class',
  'object-detection': 'Object Det', 'automatic-speech-recognition': 'ASR',
  'translation': 'Translation', 'summarization': 'Summarization',
  'feature-extraction': 'Feature Ext', 'image-generation': 'Image Gen',
  'visual-question-answering': 'VQA', 'fill-mask': 'Fill Mask',
}

export async function GET() {
  const cfg = getConfig()
  const arxivCategories = cfg.interests?.arxiv_categories ?? ['cs.LG', 'cs.AI']
  const isMLStudent = arxivCategories.some(c => ['cs.LG', 'cs.AI', 'cs.CV', 'cs.NLP'].includes(c))

  // Try Coral first (huggingface × hackernews JOIN)
  const coralResult = await coralQuery(CORAL_SQL, 3 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    return Response.json({ rows: coralResult.rows, is_mock: false,
      meta: { sources: ['huggingface', 'hackernews'], query: coralResult.query, via_coral: true } })
  }

  // Direct API: fetch trending models + cross with HN
  const [byDownloads, byLikes] = await Promise.all([
    fetchHFModels({ sort: 'downloads', limit: 8, filter: isMLStudent ? 'task_categories:text-generation' : undefined }),
    fetchHFModels({ sort: 'likes', limit: 6 }),
  ])

  // Deduplicate
  const seen = new Set<string>()
  const allModels = [...byDownloads, ...byLikes].filter(m => {
    if (seen.has(m.id)) return false; seen.add(m.id); return true
  }).slice(0, 10)

  // Cross with HN — check if any model is being discussed
  const hnMentions = await searchHN('huggingface model llm', { minPoints: 10, maxAgeHours: 168, limit: 10 })

  const rows = allModels.map(m => {
    const shortName = m.id.split('/')[1] ?? m.id
    const hnMatch = hnMentions.find(h => h.title.toLowerCase().includes(shortName.toLowerCase()))
    return {
      model_id: m.id,
      author: m.author,
      name: shortName,
      downloads: m.downloads,
      downloads_fmt: fmt(m.downloads),
      likes: m.likes,
      pipeline: PIPELINE_LABELS[m.pipeline_tag] ?? m.pipeline_tag ?? 'General',
      tags: (m.tags ?? []).filter(t => !t.startsWith('arxiv')).slice(0, 4),
      last_modified: m.lastModified,
      hf_url: `https://huggingface.co/${m.id}`,
      hn_title: hnMatch?.title ?? null,
      hn_url: hnMatch ? (hnMatch.url ?? `https://news.ycombinator.com/item?id=${hnMatch.objectID}`) : null,
      hn_points: hnMatch?.points ?? 0,
    }
  })

  return Response.json({ rows, is_mock: false,
    meta: { sources: ['huggingface', 'hackernews'], query: 'HuggingFace API + HN Algolia (Coral: coral source add --spec ./coral/sources/huggingface.yaml)', via_coral: false } })
}
