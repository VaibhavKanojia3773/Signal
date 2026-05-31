import { getUserRepos, getUserEvents, daysSince, ghHeaders } from '@/lib/github-api'
import { getGitHubUsername, getConfig } from '@/lib/config'

export interface Badge {
  id: string
  icon: string
  name: string
  description: string
  earned: boolean
  evidence: string
  color: string
}

async function getCommitHours(username: string): Promise<number[]> {
  try {
    const res = await fetch(
      `https://api.github.com/users/${username}/events?per_page=100`,
      { headers: ghHeaders() as HeadersInit }
    )
    if (!res.ok) return []
    const events = await res.json() as Array<{ type: string; created_at: string; payload: { commits?: unknown[] } }>
    return events
      .filter(e => e.type === 'PushEvent')
      .map(e => new Date(e.created_at).getHours())
  } catch { return [] }
}

export async function GET() {
  const username = getGitHubUsername()
  const cfg = getConfig()

  const [repos, events, commitHours] = await Promise.all([
    getUserRepos(username),
    getUserEvents(username),
    getCommitHours(username),
  ])

  const pushEvents = events.filter(e => e.type === 'PushEvent')
  const recentRepos = repos.filter(r => daysSince(r.pushed_at) <= 14)
  const allLanguages = [...new Set(repos.filter(r => r.language).map(r => r.language!))]
  const recentLanguages = [...new Set(recentRepos.filter(r => r.language).map(r => r.language!))]

  // Night commits: between 10pm (22) and 4am (4)
  const nightCommits = commitHours.filter(h => h >= 22 || h <= 4)
  // Weekend commits
  const weekendCommits = events.filter(e => {
    const day = new Date(e.created_at).getDay()
    return (day === 0 || day === 6) && e.type === 'PushEvent'
  })

  // Commits per day (for streak/on-fire check)
  const commitsByDay: Record<string, number> = {}
  for (const e of pushEvents) {
    const day = e.created_at.slice(0, 10)
    commitsByDay[day] = (commitsByDay[day] ?? 0) + 1
  }
  const maxCommitsInDay = Math.max(0, ...Object.values(commitsByDay))

  // Consecutive days with commits (streak)
  const sortedDays = Object.keys(commitsByDay).sort().reverse()
  let streak = 0
  for (let i = 0; i < sortedDays.length; i++) {
    const expected = new Date()
    expected.setDate(expected.getDate() - i)
    if (sortedDays[i] === expected.toISOString().slice(0, 10)) streak++
    else break
  }

  const isMLStack = cfg.stack.topics.some(t => ['llms', 'ml', 'ai', 'agents', 'machine-learning'].includes(t.toLowerCase()))
    || cfg.interests?.arxiv_categories?.some(c => ['cs.LG', 'cs.AI', 'cs.CV'].includes(c))

  const hasPyTorch = cfg.stack.frameworks?.some(f => ['pytorch', 'tensorflow', 'keras'].includes(f.toLowerCase()))

  const badges: Badge[] = [
    {
      id: 'night_owl',
      icon: '🦉',
      name: 'Night Owl',
      description: 'Commits after 10pm',
      earned: nightCommits.length >= 3,
      evidence: nightCommits.length >= 3 ? `${nightCommits.length} late-night commits` : `Need 3+ (have ${nightCommits.length})`,
      color: '#5a3878',
    },
    {
      id: 'weekend_warrior',
      icon: '💪',
      name: 'Weekend Warrior',
      description: 'Commits on weekends',
      earned: weekendCommits.length >= 2,
      evidence: weekendCommits.length >= 2 ? `${weekendCommits.length} weekend commits` : `Need 2+ (have ${weekendCommits.length})`,
      color: '#c05000',
    },
    {
      id: 'polyglot',
      icon: '🌐',
      name: 'Polyglot',
      description: '3+ languages in repos',
      earned: allLanguages.length >= 3,
      evidence: allLanguages.length >= 3 ? allLanguages.slice(0, 3).join(', ') : `${allLanguages.length} languages so far`,
      color: '#1a5c1a',
    },
    {
      id: 'on_fire',
      icon: '🔥',
      name: 'On Fire',
      description: '5+ commits in one day',
      earned: maxCommitsInDay >= 5,
      evidence: maxCommitsInDay >= 5 ? `${maxCommitsInDay} commits in one day` : `Best: ${maxCommitsInDay} (need 5)`,
      color: '#c41e1e',
    },
    {
      id: 'streak',
      icon: '⚡',
      name: 'Streak',
      description: '3+ consecutive days coding',
      earned: streak >= 3,
      evidence: streak >= 3 ? `${streak}-day streak 🎯` : `${streak} days (need 3)`,
      color: '#d4900a',
    },
    {
      id: 'ml_researcher',
      icon: '🔬',
      name: 'ML Researcher',
      description: 'ML/AI in your stack',
      earned: isMLStack,
      evidence: isMLStack ? `Stack: ${cfg.stack.topics.slice(0, 2).join(', ')}` : 'Add ml/ai to stack topics',
      color: '#7b2d8b',
    },
    {
      id: 'model_watcher',
      icon: '🤗',
      name: 'Model Watcher',
      description: 'Deep learning frameworks in stack',
      earned: hasPyTorch ?? false,
      evidence: hasPyTorch ? 'PyTorch/TF in stack' : 'Add pytorch/tensorflow to frameworks',
      color: '#ffbd00',
    },
    {
      id: 'builder',
      icon: '🏗️',
      name: 'Builder',
      description: '3+ active repos this month',
      earned: recentRepos.length >= 3,
      evidence: recentRepos.length >= 3 ? `${recentRepos.length} active repos` : `${recentRepos.length}/3 active`,
      color: '#0d3b8c',
    },
    {
      id: 'coral_pioneer',
      icon: '🪸',
      name: 'Coral Pioneer',
      description: 'Building with Coral SQL',
      earned: true, // Always earned — they ARE using SIGNAL
      evidence: 'Running SIGNAL with Coral SQL',
      color: '#00b4c8',
    },
  ]

  const earned = badges.filter(b => b.earned).length

  return Response.json({ badges, earned, total: badges.length, streak })
}
