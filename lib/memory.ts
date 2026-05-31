import fs from 'fs'
import path from 'path'
import type { AgentQuery, AgentAction } from '@/lib/agent-types'

const DATA_DIR = path.join(process.cwd(), 'data')
const INTERACTIONS_FILE = path.join(DATA_DIR, 'interactions.json')
const ACTIONS_FILE = path.join(DATA_DIR, 'actions.json')

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true })
  }
}

function readJSON<T>(filePath: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T
  } catch {
    return fallback
  }
}

function writeJSON(filePath: string, data: unknown): void {
  ensureDataDir()
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8')
}

// ── Interactions ─────────────────────────────────────────────────────────────

export interface Interaction {
  id: string
  timestamp: string
  question: string
  answer: string
  queries: AgentQuery[]
  actions: AgentAction[]
}

export function appendInteraction(entry: Omit<Interaction, 'id'>): void {
  const all = readJSON<Interaction[]>(INTERACTIONS_FILE, [])
  all.unshift({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...entry })
  writeJSON(INTERACTIONS_FILE, all.slice(0, 100))
}

export function getRecentInteractions(limit = 10): Interaction[] {
  return readJSON<Interaction[]>(INTERACTIONS_FILE, []).slice(0, limit)
}

// ── Actions log ───────────────────────────────────────────────────────────────

export interface StoredAction {
  id: string
  timestamp: string
  type: 'github_issue' | 'notion_entry' | 'calendar_block'
  title: string
  details: Record<string, unknown>
  success: boolean
  error?: string
}

export function appendAction(action: Omit<StoredAction, 'id' | 'timestamp'>): void {
  const all = readJSON<StoredAction[]>(ACTIONS_FILE, [])
  all.unshift({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: new Date().toISOString(),
    ...action,
  })
  writeJSON(ACTIONS_FILE, all.slice(0, 200))
}

export function getTodaysActions(): StoredAction[] {
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)
  return readJSON<StoredAction[]>(ACTIONS_FILE, []).filter(
    (a) => new Date(a.timestamp) >= todayStart
  )
}

export function getAllActions(limit = 50): StoredAction[] {
  return readJSON<StoredAction[]>(ACTIONS_FILE, []).slice(0, limit)
}
