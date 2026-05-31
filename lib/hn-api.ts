// HackerNews via Algolia API — completely free, no auth, no rate limits
const HN = 'https://hn.algolia.com/api/v1'

export interface HNStory {
  objectID: string
  title: string
  url: string | null
  points: number
  num_comments: number
  author: string
  created_at: string
  story_text: string | null
}

export async function searchHN(
  query: string,
  options: { minPoints?: number; maxAgeHours?: number; limit?: number } = {}
): Promise<HNStory[]> {
  const { minPoints = 0, maxAgeHours = 48, limit = 20 } = options
  const since = Math.floor(Date.now() / 1000 - maxAgeHours * 3600)

  const filters = [`created_at_i>${since}`]
  if (minPoints > 0) filters.push(`points>${minPoints}`)

  const params = new URLSearchParams({
    query,
    tags: 'story',
    hitsPerPage: String(limit),
    numericFilters: filters.join(','),
  })

  try {
    const res = await fetch(`${HN}/search?${params}`)
    if (!res.ok) return []
    const data = (await res.json()) as { hits: HNStory[] }
    return data.hits ?? []
  } catch {
    return []
  }
}

export async function topStoriesHN(limit = 20, maxAgeHours = 48): Promise<HNStory[]> {
  const since = Math.floor(Date.now() / 1000 - maxAgeHours * 3600)
  const params = new URLSearchParams({
    tags: 'story',
    hitsPerPage: String(limit),
    numericFilters: `points>80,created_at_i>${since}`,
  })
  try {
    const res = await fetch(`${HN}/search?${params}`)
    if (!res.ok) return []
    const data = (await res.json()) as { hits: HNStory[] }
    return data.hits ?? []
  } catch {
    return []
  }
}
