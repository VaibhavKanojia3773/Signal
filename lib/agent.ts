import Groq from 'groq-sdk'
import { coralQuery } from '@/coral/client'
import { getConfig, getGitHubUsername } from '@/lib/config'
import { createGitHubIssue, createNotionEntry, addCalendarBlock } from '@/lib/actions'
import { appendAction } from '@/lib/memory'
import type { AgentQuery, AgentAction, AgentEvent, AgentResult } from '@/lib/agent-types'

export type { AgentQuery, AgentAction, AgentEvent, AgentResult }

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// ── Tool definitions the LLM can call ────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const AGENT_TOOLS: any[] = [
  {
    type: 'function',
    function: {
      name: 'query_coral',
      description: `Execute a SQL query across connected developer data sources via Coral.
Available schemas and tables:
- github.commits    (sha, message, author_email, committed_at, repo_name, additions, deletions)
- github.issues     (number, title, state, created_at, closed_at, assignee, labels, body)
- github.pull_requests (number, title, state, created_at, merged_at, author)
- github.repositories  (name, description, stargazers_count, forks_count, language, pushed_at, archived)
- notion.pages      (id, title, created_time, last_edited_time, url)
- notion.tasks      (id, title, status, due_date, created_time, last_edited_time)
- google_calendar.events (id, summary, start_time, end_time, attendees)
- claude.conversations   (id, title, started_at, message_count, last_tool_used)
- hackernews.stories     (objectID, title, url, points, num_comments, author, created_at)
- hackernews.recent      (objectID, title, url, points, author, created_at)
- arxiv.papers           (id, title, summary, published, authors, categories)
Cross-source JOINs are fully supported — this is Coral's core capability.
If a source isn't connected, Coral returns 0 rows (not an error).`,
      parameters: {
        type: 'object',
        properties: {
          sql: {
            type: 'string',
            description: 'Complete SQL query to execute via Coral',
          },
          reasoning: {
            type: 'string',
            description: 'One sentence: why this query helps answer the question',
          },
        },
        required: ['sql', 'reasoning'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_github_issue',
      description:
        'Create a real GitHub issue as a proactive agent action. Use when you detect a neglected task or actionable finding.',
      parameters: {
        type: 'object',
        properties: {
          owner: { type: 'string', description: 'Repository owner (GitHub username)' },
          repo:  { type: 'string', description: 'Repository name' },
          title: { type: 'string', description: 'Issue title — concise and actionable' },
          body:  { type: 'string', description: 'Issue body in markdown with context' },
          labels: {
            type: 'array',
            items: { type: 'string' },
            description: 'Labels to apply, e.g. ["reminder", "the-diff"]',
          },
        },
        required: ['owner', 'repo', 'title'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_notion_entry',
      description:
        'Create a Notion page/reminder as a proactive agent action. Use for insights, revival opportunities, or reminders.',
      parameters: {
        type: 'object',
        properties: {
          title:      { type: 'string', description: 'Page title' },
          content:    { type: 'string', description: 'Page body in markdown' },
          entry_type: {
            type: 'string',
            enum: ['reminder', 'insight', 'opportunity', 'draft'],
            description: 'Category of this entry',
          },
        },
        required: ['title', 'entry_type'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_calendar_block',
      description:
        'Block focused work time on Google Calendar. Use when detecting focus deficit or burnout signals.',
      parameters: {
        type: 'object',
        properties: {
          title:            { type: 'string', description: 'Event title' },
          duration_minutes: { type: 'number', description: 'Duration: 30, 60, 90, or 120' },
          when: {
            type: 'string',
            enum: ['today_morning', 'today_afternoon', 'tomorrow_morning', 'tomorrow_afternoon'],
          },
          notes: { type: 'string', description: 'Optional event description/notes' },
        },
        required: ['title', 'duration_minutes', 'when'],
      },
    },
  },
]

// ── System prompt ─────────────────────────────────────────────────────────────

function buildSystemPrompt(): string {
  const cfg = getConfig()
  const username = getGitHubUsername()
  return `You are the First Mate — the personal developer intelligence agent powering THE DIFF newspaper.

Developer profile:
- GitHub: ${username}
- Stack: ${cfg.stack.languages.join(', ')} / ${cfg.stack.frameworks.join(', ')}
- Focus areas: ${cfg.stack.topics.join(', ')}

Your job: answer the developer's question by querying their data via Coral SQL, synthesize findings, and take proactive actions when warranted.

Rules:
1. ALWAYS call query_coral at least once. Never answer from assumptions.
2. Use cross-source JOINs when the question spans multiple systems.
3. When you detect an actionable pattern (ignored task >14d, burnout signal, revival opportunity), call the appropriate action tool.
4. Be direct and honest. Never soften bad findings with "perhaps" or "it seems".
5. Write your final answer as editorial newspaper copy: concise, authoritative, 2-4 sentences.
6. If a source returns 0 rows, note that source may not be connected yet, but still synthesize from available data.`
}

// ── Core agent loop ───────────────────────────────────────────────────────────

export async function runAgentLoop(
  question: string,
  onEvent: (event: AgentEvent) => void
): Promise<AgentResult> {
  const queries: AgentQuery[] = []
  const actions: AgentAction[] = []

  if (!process.env.GROQ_API_KEY) {
    onEvent({ type: 'error', message: 'GROQ_API_KEY not set. Add it to .env.local to activate the agent.' })
    return {
      answer: 'Agent not configured — add GROQ_API_KEY to .env.local.',
      queries,
      actions,
    }
  }

  onEvent({ type: 'thinking', message: 'Your First Mate is investigating...' })

  const messages: Groq.Chat.ChatCompletionMessageParam[] = [
    { role: 'system', content: buildSystemPrompt() },
    { role: 'user', content: question },
  ]

  for (let turn = 0; turn < 8; turn++) {
    let response: Groq.Chat.ChatCompletion

    try {
      response = await groq.chat.completions.create({
        model: 'llama-3.3-70b-versatile',
        messages,
        tools: AGENT_TOOLS,
        tool_choice: 'auto',
        max_tokens: 900,
        temperature: 0.25,
      })
    } catch (err) {
      onEvent({ type: 'error', message: `Groq error: ${String(err)}` })
      break
    }

    const choice = response.choices[0]
    messages.push(choice.message)

    // Final answer — no more tool calls
    if (choice.finish_reason === 'stop' || !choice.message.tool_calls?.length) {
      const answer = choice.message.content ?? 'Investigation complete.'
      onEvent({ type: 'answer', content: answer, queries, actions })
      return { answer, queries, actions }
    }

    // Execute each tool call
    for (const toolCall of choice.message.tool_calls) {
      const args = JSON.parse(toolCall.function.arguments) as Record<string, unknown>
      let toolResult: unknown = {}

      switch (toolCall.function.name) {
        case 'query_coral': {
          const sql = args.sql as string
          const reasoning = args.reasoning as string
          const sources = extractSources(sql)

          onEvent({ type: 'query', sql, reasoning, sources })

          const coralResult = await coralQuery(sql, 0)
          queries.push({
            sql,
            reasoning,
            rowCount: coralResult.rows.length,
            sources: coralResult.sources.length ? coralResult.sources : sources,
            executionMs: coralResult.executionMs,
            error: coralResult.error,
          })

          onEvent({
            type: 'query_result',
            sql,
            rowCount: coralResult.rows.length,
            executionMs: coralResult.executionMs,
            error: coralResult.error,
          })

          toolResult = {
            rows: coralResult.rows.slice(0, 25),
            rowCount: coralResult.rows.length,
            error: coralResult.error,
            hint: coralResult.error
              ? 'Source may not be connected. Run: coral source add'
              : undefined,
          }
          break
        }

        case 'create_github_issue': {
          const a = args as { owner: string; repo: string; title: string; body?: string; labels?: string[] }
          onEvent({ type: 'action', actionType: 'github_issue', title: `${a.owner}/${a.repo}: ${a.title}` })

          const result = await createGitHubIssue(a)
          const action: AgentAction = {
            type: 'github_issue',
            title: a.title,
            details: { owner: a.owner, repo: a.repo, url: (result as { html_url?: string }).html_url },
            success: !result.error,
            error: result.error,
          }
          actions.push(action)
          if (!result.error) appendAction(action)

          onEvent({ type: 'action_result', actionType: 'github_issue', success: !result.error, error: result.error })
          toolResult = result
          break
        }

        case 'create_notion_entry': {
          const a = args as { title: string; content?: string; entry_type: string }
          onEvent({ type: 'action', actionType: 'notion_entry', title: a.title })

          const result = await createNotionEntry(a)
          const action: AgentAction = {
            type: 'notion_entry',
            title: a.title,
            details: { entry_type: a.entry_type, url: (result as { url?: string }).url },
            success: !result.error,
            error: result.error,
          }
          actions.push(action)
          if (!result.error) appendAction(action)

          onEvent({ type: 'action_result', actionType: 'notion_entry', success: !result.error, error: result.error })
          toolResult = result
          break
        }

        case 'add_calendar_block': {
          const a = args as { title: string; duration_minutes: number; when: string; notes?: string }
          onEvent({ type: 'action', actionType: 'calendar_block', title: `${a.duration_minutes}min: ${a.title}` })

          const result = await addCalendarBlock(a)
          const action: AgentAction = {
            type: 'calendar_block',
            title: a.title,
            details: { duration: a.duration_minutes, when: a.when, scheduledFor: (result as { startTime?: string }).startTime },
            success: !result.error,
            error: result.error,
          }
          actions.push(action)
          if (!result.error) appendAction(action)

          onEvent({ type: 'action_result', actionType: 'calendar_block', success: !result.error, error: result.error })
          toolResult = result
          break
        }
      }

      messages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: JSON.stringify(toolResult),
      })
    }
  }

  const answer = 'Investigation reached maximum depth.'
  onEvent({ type: 'answer', content: answer, queries, actions })
  return { answer, queries, actions }
}

function extractSources(sql: string): string[] {
  return [
    ...new Set(
      (sql.match(/\b([a-z_]+)\.[a-z_]+/gi) ?? [])
        .map((s) => s.split('.')[0].toLowerCase())
        .filter((s) => !['coral', 'local'].includes(s))
    ),
  ]
}
