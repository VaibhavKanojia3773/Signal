// Shared types used by agent.ts, memory.ts, and components

export interface AgentQuery {
  sql: string
  reasoning: string
  rowCount: number
  sources: string[]
  executionMs: number
  error?: string
}

export interface AgentAction {
  type: 'github_issue' | 'notion_entry' | 'calendar_block'
  title: string
  details: Record<string, unknown>
  success: boolean
  error?: string
}

export type AgentEvent =
  | { type: 'thinking'; message: string }
  | { type: 'query'; sql: string; reasoning: string; sources: string[] }
  | { type: 'query_result'; sql: string; rowCount: number; executionMs: number; error?: string }
  | { type: 'action'; actionType: string; title: string }
  | { type: 'action_result'; actionType: string; success: boolean; error?: string }
  | { type: 'answer'; content: string; queries: AgentQuery[]; actions: AgentAction[] }
  | { type: 'error'; message: string }
  | { type: 'done' }

export interface AgentResult {
  answer: string
  queries: AgentQuery[]
  actions: AgentAction[]
}
