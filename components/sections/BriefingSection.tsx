import CoralBadge from '@/components/CoralBadge'

interface BriefingRow {
  type?: string
  detail?: string
  ts?: string
}

interface BriefingData {
  rows: BriefingRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

const TYPE_ICONS: Record<string, string> = {
  commit:         '◆',
  calendar:       '📅',
  notion_waiting: '⏳',
  gmail_waiting:  '✉️',
}

export default function BriefingSection({ data }: { data: BriefingData }) {
  const { sources, query, executionMs, cached } = data.meta
  const now = new Date()
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <div className="col-inner">
      <div className="section-header">
        Morning Briefing
        <span className="fresh-live" style={{ fontSize: '0.5rem' }}>
          {timeStr}
        </span>
      </div>

      {/* Editorial */}
      <div className="body-text" style={{ marginBottom: '0.75rem' }}>
        <p>{data.editorial}</p>
      </div>

      {/* Items */}
      {data.rows.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {data.rows.map((row, i) => (
            <div
              key={i}
              style={{
                display: 'flex',
                gap: '0.5rem',
                padding: '0.32rem 0',
                borderBottom: '1px solid var(--rule-light)',
                alignItems: 'flex-start',
              }}
            >
              <span style={{ fontSize: '0.75rem', flexShrink: 0, marginTop: '0.05rem' }}>
                {TYPE_ICONS[row.type ?? ''] ?? '·'}
              </span>
              <span
                style={{
                  fontFamily: "'Source Serif 4', serif",
                  fontSize: '0.8rem',
                  color: 'var(--ink-2)',
                  lineHeight: 1.45,
                }}
              >
                {row.detail}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <p className="body-text" style={{ color: 'var(--ink-faint)', fontStyle: 'italic' }}>
          All clear. No pending items.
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
