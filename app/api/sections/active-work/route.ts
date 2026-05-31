import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos, daysSince, ghHeaders } from '@/lib/github-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername } from '@/lib/config'

// Coral: github.commits grouped by repo (requires owner + repo filters)
// We query the top repos individually  
const REPO_SQL = [
  "SELECT sha, commit__message, commit__author__date, commit__author__name",
  "FROM github.commits",
  "WHERE owner = :owner AND repo = :repo",
  "ORDER BY commit__author__date DESC",
  "LIMIT 10",
].join('\n')

interface GHCommit {
  sha: string
  commit: { message: string; author: { date: string } }
}

async function getLatestCommit(username: string, repo: string): Promise<GHCommit | null> {
  try {
    const res = await fetch(`https://api.github.com/repos/${username}/${repo}/commits?per_page=1`, { headers: ghHeaders() as HeadersInit })
    if (!res.ok) return null
    const data = await res.json() as GHCommit[]
    return data[0] ?? null
  } catch { return null }
}

async function getRecentCommits(username: string, repo: string, since: string): Promise<GHCommit[]> {
  try {
    const res = await fetch(`https://api.github.com/repos/${username}/${repo}/commits?since=${since}&per_page=20`, { headers: ghHeaders() as HeadersInit })
    return res.ok ? await res.json() as GHCommit[] : []
  } catch { return [] }
}

export async function GET() {
  const username = getGitHubUsername()

  // Use coral to get repo commits for the top active repos
  // First get repos list via direct API (faster), then use coral for commit data
  const repos = await getUserRepos(username)
  const sortedRepos = repos.sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime()).slice(0, 8)

  // Try Coral for commit data (github.commits table)
  let usedCoral = false
  const results = await Promise.all(
    sortedRepos.map(async repo => {
      const coralResult = await coralQuery(
        injectParams(REPO_SQL, { owner: username, repo: repo.name }),
        60 * 60
      )
      if (!coralResult.error && coralResult.rows.length > 0) {
        usedCoral = true
        const commits = coralResult.rows
        const sparkline = [0,0,0,0,0,0,0]
        for (const c of commits) {
          const d = daysSince(String(c.commit__author__date))
          if (d <= 6) sparkline[6-d] = (sparkline[6-d]??0) + 1
        }
        return {
          repo_name: repo.name, commits_this_week: commits.length, lines_added: 0,
          last_push: repo.pushed_at,
          latest_commit: String(commits[0]?.commit__message ?? '').split('\n')[0].slice(0,90),
          description: repo.description ?? '', language: repo.language, stars: repo.stargazers_count,
          html_url: `https://github.com/${username}/${repo.name}`, sparkline, days_ago: daysSince(repo.pushed_at),
          via_coral: true,
        }
      }
      // Direct API fallback for this repo
      const since14 = new Date(); since14.setDate(since14.getDate() - 14)
      const commits = daysSince(repo.pushed_at) <= 30 ? await getRecentCommits(username, repo.name, since14.toISOString()) : []
      let latestMsg = commits[0]?.commit.message.split('\n')[0].slice(0,90) ?? ''
      if (!latestMsg && daysSince(repo.pushed_at) <= 60) {
        const latest = await getLatestCommit(username, repo.name)
        latestMsg = latest?.commit.message.split('\n')[0].slice(0,90) ?? ''
      }
      const sparkline = [0,0,0,0,0,0,0]
      for (const c of commits) { const d = daysSince(c.commit.author.date); if(d<=6) sparkline[6-d]=(sparkline[6-d]??0)+1 }
      return {
        repo_name: repo.name, commits_this_week: commits.length, lines_added: 0,
        last_push: repo.pushed_at, latest_commit: latestMsg || repo.description || `Pushed ${daysSince(repo.pushed_at)}d ago`,
        description: repo.description ?? '', language: repo.language, stars: repo.stargazers_count,
        html_url: `https://github.com/${username}/${repo.name}`, sparkline, days_ago: daysSince(repo.pushed_at),
        via_coral: false,
      }
    })
  )

  const editorial = await generateEditorial('briefing', results.slice(0,3))
  return Response.json({ rows: results, editorial,
    meta: { sources: ['github'], query: usedCoral ? REPO_SQL : 'Direct GitHub API', executionMs: 0, cached: false, via_coral: usedCoral } })
}
