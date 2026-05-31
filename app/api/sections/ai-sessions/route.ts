import { coralQuery } from '@/coral/client'
import { getRecentInteractions } from '@/lib/memory'
import { generateEditorial } from '@/lib/groq'

// Uses coral claude.events — real Claude Code session data
// Note: camelCase columns must be quoted in coral SQL
const CORAL_SQL = [
  'SELECT "sessionId" as session_id,',
  '  COUNT(*) as event_count,',
  '  MIN(timestamp) as started_at,',
  '  MAX(timestamp) as last_event,',
  '  SUM(CASE WHEN type = \'user\' THEN 1 ELSE 0 END) as user_turns,',
  '  SUM(CASE WHEN type = \'assistant\' THEN 1 ELSE 0 END) as assistant_turns',
  'FROM claude.events',
  'WHERE timestamp > \'2026-05-01\'',
  '  AND "sessionId" IS NOT NULL',
  'GROUP BY "sessionId"',
  'ORDER BY last_event DESC',
  'LIMIT 10',
].join('\n')

export async function GET() {
  // Try Coral claude.events (source is now connected)
  const coralResult = await coralQuery(CORAL_SQL, 60 * 60)

  if (!coralResult.error && coralResult.rows.length > 0) {
    const rows = coralResult.rows.map(r => ({
      session_id: r.session_id,
      session_date: r.last_event,
      what_you_asked: `Claude Code session — ${r.user_turns} messages`,
      model: 'Claude Code (via coral claude source)',
      event_count: r.event_count,
      user_turns: r.user_turns,
      assistant_turns: r.assistant_turns,
      started_at: r.started_at,
      last_event: r.last_event,
      // Estimate ROI based on session length
      session_roi:
        (r.event_count as number) > 50 ? 'PRODUCTIVE'
        : (r.event_count as number) > 20 ? 'PARTIAL'
        : 'RABBIT_HOLE',
    }))

    const editorial = await generateEditorial('ai_sessions', rows.slice(0, 3))
    return Response.json({
      rows,
      editorial,
      source: 'coral_claude',
      meta: {
        sources: ['claude'],
        query: CORAL_SQL,
        executionMs: coralResult.executionMs,
        cached: coralResult.cached,
        via_coral: true,
      },
    })
  }

  // Fallback: First Mate conversations from memory
  const interactions = getRecentInteractions(8)
  const rows = interactions.map(interaction => ({
    session_date: interaction.timestamp,
    what_you_asked: interaction.question.slice(0, 120),
    model: 'llama-3.3-70b (First Mate)',
    commits_next_24h: 0,
    session_roi:
      interaction.actions.length > 0 ? 'PRODUCTIVE'
      : interaction.queries.length > 2 ? 'PARTIAL'
      : 'RABBIT_HOLE',
    queries_run: interaction.queries.length,
    actions_taken: interaction.actions.length,
  }))

  const editorial = await generateEditorial('ai_sessions', rows)

  return Response.json({
    rows,
    editorial,
    source: rows.length > 0 ? 'memory' : 'empty',
    meta: {
      sources: ['first_mate_memory'],
      query: 'Local memory fallback (coral claude source not returning data)',
      executionMs: 0,
      cached: false,
      via_coral: false,
    },
  })
}
