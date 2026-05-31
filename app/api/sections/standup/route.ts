// Daily Stand-Up Generator — real GitHub commits → Groq → formatted standup
import { getUserRepos, ghHeaders } from '@/lib/github-api'
import Groq from 'groq-sdk'
import { getGitHubUsername } from '@/lib/config'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

interface GHCommit {
  commit: { message: string; author: { date: string } }
}
interface GHIssue {
  number: number
  title: string
  state: string
  html_url: string
}

async function getRecentCommitsForStandup(username: string, repo: string): Promise<GHCommit[]> {
  const since = new Date()
  since.setDate(since.getDate() - 7)
  try {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repo}/commits?since=${since.toISOString()}&per_page=10`,
      { headers: ghHeaders() as HeadersInit }
    )
    return res.ok ? await res.json() as GHCommit[] : []
  } catch { return [] }
}

async function getOpenIssues(username: string, repo: string): Promise<GHIssue[]> {
  try {
    const res = await fetch(
      `https://api.github.com/repos/${username}/${repo}/issues?state=open&per_page=3`,
      { headers: ghHeaders() as HeadersInit }
    )
    return res.ok ? await res.json() as GHIssue[] : []
  } catch { return [] }
}

export async function GET() {
  const username = getGitHubUsername()
  const repos = await getUserRepos(username)

  // Get recently active repos (last 14 days)
  const activeRepos = repos
    .filter(r => Math.floor((Date.now() - new Date(r.pushed_at).getTime()) / 86_400_000) <= 14)
    .slice(0, 5)

  // Fetch this week's commits + open issues for each active repo
  const repoData = await Promise.all(
    activeRepos.map(async (repo) => ({
      name: repo.name,
      language: repo.language,
      commits: await getRecentCommitsForStandup(username, repo.name),
      issues: await getOpenIssues(username, repo.name),
    }))
  )

  const hasCommits = repoData.some(r => r.commits.length > 0)

  // Build context for Groq
  const recentWork = repoData
    .filter(r => r.commits.length > 0)
    .map(r => `${r.name} (${r.language ?? 'code'}): ${r.commits.map((c: GHCommit) => c.commit.message.split('\n')[0]).join('; ')}`)
    .join('\n')

  const openWork = repoData
    .filter(r => r.issues.length > 0)
    .map(r => `${r.name}: ${r.issues.map(i => i.title).join(', ')}`)
    .join('\n')

  const allRepoNames = activeRepos.map(r => r.name).join(', ')

  // Generate standup with Groq (or use fallback template)
  let standupText = ''

  if (process.env.GROQ_API_KEY && hasCommits) {
    try {
      const res = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        max_tokens: 250,
        temperature: 0.4,
        messages: [{
          role: 'system',
          content: 'You write concise daily standups for developers. Format: Yesterday, Today, Blockers. Use bullet points. Keep it under 80 words total. Be specific about what was done.',
        }, {
          role: 'user',
          content: `GitHub username: ${username}
Active repos: ${allRepoNames}
Yesterday's commits:
${recentWork || 'No commits this week.'}
Open issues/tasks:
${openWork || 'No open issues.'}
Write a standup.`,
        }],
      })
      standupText = res.choices[0]?.message?.content?.trim() ?? ''
    } catch { /* fall through to template */ }
  }

  // Template fallback (works without Groq)
  if (!standupText) {
    const yesterdayLines = repoData
      .filter(r => r.commits.length > 0)
      .map(r => `• ${r.name}: ${r.commits[0]?.commit.message.split('\n')[0].slice(0, 70)}`)
    const todayLines = repoData
      .filter(r => r.issues.length > 0)
      .map(r => `• ${r.name}: ${r.issues[0]?.title.slice(0, 60)}`)

    standupText = [
      'This week I:',
      ...(yesterdayLines.length ? yesterdayLines : ['• No commits yesterday']),
      '',
      'Today I plan to:',
      ...(todayLines.length ? todayLines : activeRepos.slice(0, 2).map(r => `• Continue work on ${r.name}`)),
      '',
      'Blockers: None',
    ].join('\n')
  }

  return Response.json({
    standup: standupText,
    repos_active: activeRepos.length,
    had_commits_yesterday: hasCommits,
    generated_at: new Date().toISOString(),
    meta: { sources: ['github'], query: 'GitHub commits + issues → Groq standup generation' },
  })
}
