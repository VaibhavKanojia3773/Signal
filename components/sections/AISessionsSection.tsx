import CoralBadge from '@/components/CoralBadge'

interface SessionRow {
  session_date?: string
  what_you_asked?: string
  commits_next_24h?: number
  lines_after_session?: number
  session_roi?: string
}

interface AISessionsData {
  rows: SessionRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

const ROI_STYLE: Record<string, string> = {
  PRODUCTIVE:  'roi-productive',
  PARTIAL:     'roi-partial',
  RABBIT_HOLE: 'roi-rabbit-hole',
}

export default function AISessionsSection({ data }: { data: AISessionsData }) {
  const { sources, query, executionMs, cached } = data.meta

  return (
    <div className="col-inner section-ai">
      <div className="section-header section-header-navy">
        AI Sessions
        <span
          style={{
            fontSize: '0.5rem',
            fontFamily: "'Libre Franklin', sans-serif",
            fontStyle: 'italic',
            color: 'var(--ink-faint)',
            letterSpacing: 0,
            textTransform: 'none',
            fontWeight: 400,
          }}
        >
          via coral claude source
        </span>
      </div>

      <div className="body-text" style={{ marginBottom: '0.85rem' }}>
        <p>{data.editorial}</p>
      </div>

      {data.rows.length > 0 ? (
        <div>
          {/* Header row */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '70px 1fr auto',
              gap: '0.45rem',
              padding: '0.25rem 0',
              borderBottom: '2px solid var(--rule-light)',
              fontFamily: "'Libre Franklin', sans-serif",
              fontSize: '0.57rem',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
              color: 'var(--ink-faint)',
            }}
          >
            <span>Date</span>
            <span>Prompt</span>
            <span>ROI</span>
          </div>

          {data.rows.slice(0, 8).map((row, i) => (
            <div key={i} className="session-row">
              <span
                style={{
                  fontFamily: "'Libre Franklin', sans-serif",
                  fontSize: '0.68rem',
                  color: 'var(--ink-light)',
                }}
              >
                {row.session_date
                  ? new Date(row.session_date).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                    })
                  : '—'}
              </span>
              <span
                style={{
                  fontFamily: "'Source Serif 4', serif",
                  color: 'var(--ink-2)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  fontStyle: 'italic',
                }}
              >
                {row.what_you_asked
                  ? `"${row.what_you_asked.slice(0, 80)}${row.what_you_asked.length > 80 ? '…' : ''}"`
                  : '—'}
              </span>
              <span className={`roi-pill ${ROI_STYLE[row.session_roi ?? ''] ?? ''}`}>
                {row.session_roi === 'PRODUCTIVE'
                  ? `⚡ ${row.lines_after_session}ln`
                  : row.session_roi === 'PARTIAL'
                  ? '⚖️ Partial'
                  : '🕳️ None'}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p
          className="body-text"
          style={{ color: 'var(--ink-faint)', fontStyle: 'italic' }}
        >
          No Claude Code sessions found in the last 14 days.
          Connect the <code>claude</code> source: <code>coral source add --interactive claude</code>
        </p>
      )}

      <CoralBadge
        sources={sources}
        query={query}
        executionMs={executionMs}
        cached={cached}
        ttlHours={24}
      />
    </div>
  )
}
