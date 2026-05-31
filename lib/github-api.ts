// Direct GitHub REST API — free tier: 60 req/hr unauthenticated, 5000/hr with GITHUB_TOKEN
const GH = 'https://api.github.com'

export function ghHeaders(): HeadersInit {
  const token = process.env.GITHUB_TOKEN
  return {
    Accept: 'application/vnd.github.v3+json',
    'User-Agent': 'the-diff/1.0',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function ghFetch<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${GH}${path}`, {
      headers: ghHeaders(),
      next: { revalidate: 3600 },
    })
    if (!res.ok) return null
    return res.json() as Promise<T>
  } catch {
    return null
  }
}

export interface GHRepo {
  name: string
  full_name: string
  description: string | null
  html_url: string
  stargazers_count: number
  forks_count: number
  open_issues_count: number
  language: string | null
  pushed_at: string
  created_at: string
  topics: string[]
  archived: boolean
  fork: boolean
  default_branch: string
}

export interface GHEvent {
  id: string
  type: string
  repo: { name: string; url: string }
  created_at: string
  payload: {
    commits?: Array<{ sha: string; message: string; author: { name: string } }>
    head?: string
    ref?: string
    action?: string
    pull_request?: { title: string; additions: number; deletions: number; merged: boolean }
    issue?: { title: string; number: number }
  }
}

export async function getUserRepos(username: string): Promise<GHRepo[]> {
  const data = await ghFetch<GHRepo[]>(
    `/users/${username}/repos?type=owner&sort=pushed&per_page=30`
  )
  return (data ?? []).filter((r) => !r.fork)
}

export async function getUserEvents(username: string): Promise<GHEvent[]> {
  const data = await ghFetch<GHEvent[]>(`/users/${username}/events?per_page=30`)
  return data ?? []
}

// Days since a date string
export function daysSince(dateStr: string): number {
  return Math.floor((Date.now() - new Date(dateStr).getTime()) / 86_400_000)
}
