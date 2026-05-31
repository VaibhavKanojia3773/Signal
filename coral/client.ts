import { exec } from 'child_process'
import { promisify } from 'util'
import path from 'path'

const execAsync = promisify(exec)

// Coral binary path — works on both Windows and WSL
// On Windows, npm global bin is in AppData/Roaming/npm
const CORAL_PATHS = [
  'coral',                                          // already in PATH
  'coral.exe',                                      // Windows in PATH
  path.join(process.env.APPDATA ?? '', 'npm', 'coral.exe'), // Windows npm global
  '/usr/local/bin/coral',                           // macOS/Linux
  path.join(process.env.HOME ?? '', '.local/bin/coral'), // Linux user install
]

let _coralBin: string | null = null

async function findCoralBin(): Promise<string | null> {
  if (_coralBin !== null) return _coralBin

  for (const p of CORAL_PATHS) {
    if (!p) continue
    try {
      await execAsync(`"${p}" --version`, { timeout: 5_000 })
      _coralBin = p
      return p
    } catch { /* try next */ }
  }

  _coralBin = '' // mark as not found, don't retry
  return null
}

export interface CoralResult {
  rows: Record<string, unknown>[]
  query: string
  sources: string[]
  executionMs: number
  cached: boolean
  error?: string
  coral_installed?: boolean
}

// Simple in-memory cache keyed by query
const queryCache = new Map<string, { data: CoralResult; expiresAt: number }>()

export async function coralQuery(
  sql: string,
  ttlSeconds = 3600
): Promise<CoralResult> {
  const key = sql.replace(/\s+/g, ' ').trim().toLowerCase()
  const cached = queryCache.get(key)

  if (cached && Date.now() < cached.expiresAt) {
    return { ...cached.data, cached: true }
  }

  const start = Date.now()

  const sources = [
    ...new Set(
      (sql.match(/\b([a-z_]+)\.[a-z_]+/gi) ?? [])
        .map((s) => s.split('.')[0].toLowerCase())
        .filter((s) => !['coral', 'local'].includes(s))
    ),
  ]

  // Check coral is available
  const bin = await findCoralBin()
  if (!bin) {
    return {
      rows: [],
      query: sql,
      sources,
      executionMs: Date.now() - start,
      cached: false,
      coral_installed: false,
      error: 'Coral CLI not found. Install from https://github.com/withcoral/coral/releases',
    }
  }

  try {
    const escaped = sql
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, ' ')
      .replace(/\r/g, '')

    const { stdout } = await execAsync(`"${bin}" sql --format json "${escaped}"`, {
      timeout: 30_000,
    })

    const rows = JSON.parse(stdout.trim() || '[]')
    const result: CoralResult = {
      rows: Array.isArray(rows) ? rows : [rows],
      query: sql,
      sources,
      executionMs: Date.now() - start,
      cached: false,
      coral_installed: true,
    }

    queryCache.set(key, {
      data: result,
      expiresAt: Date.now() + ttlSeconds * 1000,
    })

    return result
  } catch (err) {
    const errStr = String(err)
    // Distinguish "source not connected" from other errors
    const isSourceError = errStr.includes('source') || errStr.includes('not found') || errStr.includes('schema')
    return {
      rows: [],
      query: sql,
      sources,
      executionMs: Date.now() - start,
      cached: false,
      coral_installed: true,
      error: isSourceError
        ? `Source not connected. Run: coral source add --interactive ${sources[0] ?? 'github'}`
        : errStr,
    }
  }
}

export function clearCache() {
  queryCache.clear()
}

export function injectParams(sql: string, params: Record<string, string>): string {
  return Object.entries(params).reduce(
    (q, [k, v]) => q.replace(new RegExp(`:${k}\\b`, 'g'), `'${v.replace(/'/g, "''")}'`),
    sql
  )
}
