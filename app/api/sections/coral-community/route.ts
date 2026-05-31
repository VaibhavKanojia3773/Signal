import { searchHN } from '@/lib/hn-api'
import { ghHeaders } from '@/lib/github-api'

interface CommunityRepo {
  name: string
  full_name: string
  description: string | null
  html_url: string
  stargazers_count: number
  language: string | null
  pushed_at: string
  owner_avatar: string
  owner_login: string
  topics: string[]
  is_fresh: boolean
}

async function searchCoralRepos(): Promise<CommunityRepo[]> {
  try {
    // Search for repos mentioning coral/withcoral updated in last 48h
    const res = await fetch(
      'https://api.github.com/search/repositories?q=coral+sql+language:typescript+OR+coral+sql+language:python+OR+withcoral&sort=updated&per_page=12&order=desc',
      { headers: ghHeaders() as HeadersInit }
    )
    if (!res.ok) return []
    const data = await res.json() as { items: Array<{
      name: string; full_name: string; description: string | null; html_url: string;
      stargazers_count: number; language: string | null; pushed_at: string;
      owner: { avatar_url: string; login: string }; topics: string[]
    }> }
    return (data.items ?? []).map(r => ({
      name: r.name,
      full_name: r.full_name,
      description: r.description,
      html_url: r.html_url,
      stargazers_count: r.stargazers_count,
      language: r.language,
      pushed_at: r.pushed_at,
      owner_avatar: r.owner.avatar_url,
      owner_login: r.owner.login,
      topics: r.topics ?? [],
      is_fresh: (Date.now() - new Date(r.pushed_at).getTime()) < 48 * 3600 * 1000,
    }))
  } catch {
    return []
  }
}

async function getWithcoralActivity() {
  try {
    const res = await fetch('https://api.github.com/orgs/withcoral/events?per_page=10', { headers: ghHeaders() as HeadersInit })
    if (!res.ok) return []
    const events = await res.json() as Array<{
      type: string; actor: { login: string; avatar_url: string }
      repo: { name: string; url: string }; created_at: string
      payload: { commits?: Array<{ message: string }>; pull_request?: { title: string }; issue?: { title: string } }
    }>
    return events.slice(0, 8).map(ev => ({
      type: ev.type,
      actor: ev.actor.login,
      actor_avatar: ev.actor.avatar_url,
      repo: ev.repo.name,
      created_at: ev.created_at,
      summary:
        ev.type === 'PushEvent' ? ev.payload.commits?.[0]?.message?.split('\n')[0]?.slice(0, 80) ?? 'pushed code'
        : ev.type === 'PullRequestEvent' ? ev.payload.pull_request?.title?.slice(0, 80) ?? 'PR activity'
        : ev.type === 'IssuesEvent' ? ev.payload.issue?.title?.slice(0, 80) ?? 'issue activity'
        : ev.type.replace('Event', ''),
    }))
  } catch {
    return []
  }
}

export async function GET() {
  const [repos, activity, hnMentions] = await Promise.all([
    searchCoralRepos(),
    getWithcoralActivity(),
    searchHN('coral sql agent', { minPoints: 1, maxAgeHours: 168, limit: 5 }),
  ])

  return Response.json({
    repos: repos.slice(0, 8),
    activity: activity.slice(0, 6),
    hn_mentions: hnMentions.slice(0, 3).map(s => ({
      title: s.title,
      url: s.url ?? `https://news.ycombinator.com/item?id=${s.objectID}`,
      points: s.points,
      created_at: s.created_at,
    })),
    fresh_count: repos.filter(r => r.is_fresh).length,
    meta: {
      sources: ['github', 'hackernews'],
      query: 'GitHub Search: coral sql + withcoral org events + HN mentions',
    },
  })
}
