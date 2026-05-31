#!/usr/bin/env node
/**
 * THE DIFF — MCP Server
 *
 * Exposes THE DIFF as tools that Claude Code (or any MCP client) can call.
 * Run: npx tsx mcp/server.ts
 * Register: claude mcp add --scope user the-diff -- npx tsx /path/to/the-diff/mcp/server.ts
 *
 * Tools exposed:
 *   ask_diff(question)     — runs the full agent loop and returns the answer
 *   get_morning_edition()  — returns the last generated morning edition
 *   coral_query(sql)       — runs a raw Coral SQL query and returns rows
 *   get_actions()          — returns today's agent actions
 */

import { runAgentLoop } from '../lib/agent'
import { coralQuery } from '../coral/client'
import { getTodaysActions, getRecentInteractions } from '../lib/memory'
import { getLastEdition } from '../lib/morning-agent'

// ── Minimal MCP stdio server (no SDK needed — just JSON-RPC over stdio) ──────

const TOOLS = [
  {
    name: 'ask_diff',
    description:
      'Ask your developer intelligence agent a natural-language question. The agent will query your data sources via Coral SQL, synthesize findings, and return an editorial answer. Can also trigger actions (GitHub issues, Notion entries, calendar blocks).',
    inputSchema: {
      type: 'object',
      properties: {
        question: {
          type: 'string',
          description: 'Your question about your developer life, codebase, or stack',
        },
      },
      required: ['question'],
    },
  },
  {
    name: 'get_morning_edition',
    description:
      "Returns the last morning edition that the agent generated — a synthesis of today's key signals across your GitHub, Notion, calendar, AI sessions, and the developer ecosystem.",
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'coral_query',
    description:
      'Run a raw Coral SQL query across your connected data sources and return the results. Use this for precise, structured data retrieval.',
    inputSchema: {
      type: 'object',
      properties: {
        sql: {
          type: 'string',
          description: 'SQL query to execute via Coral',
        },
      },
      required: ['sql'],
    },
  },
  {
    name: 'get_actions',
    description:
      "Returns the agent actions taken today (GitHub issues created, Notion entries added, calendar blocks scheduled).",
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'get_recent_interactions',
    description:
      "Returns recent questions asked to the agent and their answers — useful for context before starting a coding session.",
    inputSchema: {
      type: 'object',
      properties: {
        limit: {
          type: 'number',
          description: 'Max interactions to return (default: 5)',
        },
      },
    },
  },
]

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case 'ask_diff': {
      const question = args.question as string
      const events: string[] = []
      const result = await runAgentLoop(question, (e) => {
        if (e.type === 'query') events.push(`Queried: ${e.reasoning} [${e.sources.join(', ')}]`)
        if (e.type === 'action') events.push(`Action: ${e.actionType} — ${e.title}`)
      })
      return {
        answer: result.answer,
        queries_run: result.queries.length,
        actions_taken: result.actions.length,
        trace: events,
        queries: result.queries.map(q => ({ sql: q.sql, rows: q.rowCount, sources: q.sources })),
        actions: result.actions,
      }
    }

    case 'get_morning_edition': {
      const edition = getLastEdition()
      if (!edition) {
        return { edition: null, message: 'No morning edition generated yet. Run the morning agent first.' }
      }
      return {
        generatedAt: edition.generatedAt,
        totalQueries: edition.totalQueries,
        totalActions: edition.totalActions,
        sections: edition.investigations.map(i => ({
          section: i.section,
          answer: i.result.answer,
          queriesRun: i.result.queries.length,
          actionsToken: i.result.actions.length,
        })),
      }
    }

    case 'coral_query': {
      const sql = args.sql as string
      const result = await coralQuery(sql, 0)
      return {
        rows: result.rows,
        rowCount: result.rows.length,
        executionMs: result.executionMs,
        sources: result.sources,
        error: result.error,
      }
    }

    case 'get_actions': {
      return { actions: getTodaysActions() }
    }

    case 'get_recent_interactions': {
      const limit = (args.limit as number) ?? 5
      return { interactions: getRecentInteractions(limit) }
    }

    default:
      throw new Error(`Unknown tool: ${name}`)
  }
}

// ── JSON-RPC 2.0 over stdio ───────────────────────────────────────────────────

process.stdout.setEncoding('utf8')
process.stdin.setEncoding('utf8')

let buf = ''

process.stdin.on('data', async (chunk: string) => {
  buf += chunk
  const lines = buf.split('\n')
  buf = lines.pop() ?? ''

  for (const line of lines) {
    if (!line.trim()) continue
    let msg: { jsonrpc: string; id: unknown; method: string; params?: unknown }

    try {
      msg = JSON.parse(line) as typeof msg
    } catch {
      continue
    }

    const respond = (result: unknown) => {
      process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, result }) + '\n')
    }
    const respondError = (code: number, message: string) => {
      process.stdout.write(
        JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code, message } }) + '\n'
      )
    }

    try {
      if (msg.method === 'initialize') {
        respond({
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'the-diff', version: '1.0.0' },
        })
      } else if (msg.method === 'tools/list') {
        respond({ tools: TOOLS })
      } else if (msg.method === 'tools/call') {
        const p = msg.params as { name: string; arguments?: Record<string, unknown> }
        const result = await callTool(p.name, p.arguments ?? {})
        respond({ content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] })
      } else if (msg.method === 'notifications/initialized') {
        // no-op
      } else {
        respondError(-32601, `Method not found: ${msg.method}`)
      }
    } catch (err) {
      respondError(-32603, String(err))
    }
  }
})

process.stdin.on('end', () => process.exit(0))
