import { runAgentLoop } from '@/lib/agent'
import { appendInteraction, appendAction } from '@/lib/memory'
import fs from 'fs'
import path from 'path'
import type { AgentResult } from '@/lib/agent-types'

const DATA_DIR = path.join(process.cwd(), 'data')
const EDITION_FILE = path.join(DATA_DIR, 'last-edition.json')

export interface MorningEdition {
  generatedAt: string
  investigations: Array<{
    question: string
    section: string
    result: Omit<AgentResult, never>
  }>
  totalQueries: number
  totalActions: number
}

// The five investigations the agent runs every morning.
// Each one can query multiple sources and take real actions.
const INVESTIGATIONS = [
  {
    section: 'breaking',
    question:
      "What is the most significant technical signal happening right now in the developer ecosystem that's relevant to my stack? Search HackerNews for stories with high engagement about topics I care about, and look at any recent GitHub activity in my repos.",
  },
  {
    section: 'mirror',
    question:
      "Compare what I planned to work on (Notion tasks or GitHub issues marked In Progress) versus what I actually shipped (GitHub commits) this week. Be honest about the gap. If any task has been untouched for more than 14 days, create a GitHub issue as a reminder for the single most overdue item.",
  },
  {
    section: 'ai_sessions',
    question:
      "Analyze my recent AI coding sessions (claude.conversations source if available) and my GitHub commits. Which sessions led to actual commits and which didn't? If the majority of recent sessions produced no commits, add a 90-minute focused coding block to tomorrow morning's calendar.",
  },
  {
    section: 'graveyard',
    question:
      "Check my archived or long-dormant GitHub repositories. Are any of them gaining new stars, forks, or community attention? Cross-reference with HackerNews to see if related topics are trending. If you find a strong revival signal, create a Notion insight entry titled 'Revival Candidate: [repo name]'.",
  },
  {
    section: 'serendipity',
    question:
      "Find one unexpected, genuinely surprising connection between something I have built (GitHub repos) and something the developer world is excited about right now (top HackerNews stories). The more unexpected the connection, the better. Synthesize it as a discovery story.",
  },
]

export async function runMorningAgent(): Promise<MorningEdition> {
  const investigations: MorningEdition['investigations'] = []

  for (const inv of INVESTIGATIONS) {
    const result = await runAgentLoop(inv.question, () => {
      // No streaming during morning run — results stored directly
    })

    // Persist interactions and actions from this investigation
    appendInteraction({
      timestamp: new Date().toISOString(),
      question: inv.question,
      answer: result.answer,
      queries: result.queries,
      actions: result.actions,
    })

    for (const action of result.actions) {
      appendAction(action)
    }

    investigations.push({ question: inv.question, section: inv.section, result })
  }

  const edition: MorningEdition = {
    generatedAt: new Date().toISOString(),
    investigations,
    totalQueries: investigations.reduce((s, i) => s + i.result.queries.length, 0),
    totalActions: investigations.reduce((s, i) => s + i.result.actions.length, 0),
  }

  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })
    fs.writeFileSync(EDITION_FILE, JSON.stringify(edition, null, 2), 'utf8')
  } catch {
    // best effort
  }

  return edition
}

export function getLastEdition(): MorningEdition | null {
  try {
    return JSON.parse(fs.readFileSync(EDITION_FILE, 'utf8')) as MorningEdition
  } catch {
    return null
  }
}
