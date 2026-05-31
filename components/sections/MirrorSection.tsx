import CoralBadge from '@/components/CoralBadge'

interface MirrorRow {
  planned_task?: string
  calendar_hours_this_week?: number
  lines_written?: number
  commits_related?: number
  reality_check?: string
}

interface MirrorData {
  rows: MirrorRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

const PATTERN_LABELS: Record<string, { emoji: string; label: string; color: string }> = {
  PLANNED_NOT_BUILT: { emoji: '🕳️', label: 'Black Hole', color: 'var(--section-red)' },
  SHIPPED:           { emoji: '⚡', label: 'Shipped',    color: 'var(--live-green)' },
  IN_PROGRESS:       { emoji: '⚖️', label: 'In progress', color: 'var(--navy)' },
}

export default function MirrorSection({ data }: { data: MirrorData }) {
  const { sources, query, executionMs, cached } = data.meta

  return (
    <div className="col-inner section-mirror">
      <div className="section-header section-header-navy">
        The Mirror
        <span className="fresh-cached">Op-Ed · Weekly</span>
      </div>

      {/* Editorial copy */}
      <div className="body-text drop-cap" style={{ marginBottom: '0.85rem' }}>
        <p>{data.editorial}</p>
      </div>

      {/* Pull quote if data has standout finding */}
      {data.rows.some((r) => r.reality_check === 'PLANNED_NOT_BUILT') && (
        <blockquote className="pull-quote">
          &ldquo;Planned does not mean built.&rdquo;
        </blockquote>
      )}

      {/* Data table — compact */}
      {data.rows.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {data.rows.map((row, i) => {
            const pat = PATTERN_LABELS[row.reality_check ?? ''] ?? {
              emoji: '—', label: row.reality_check ?? '', color: 'var(--ink-faint)',
            }
            return (
              <div
                key={i}
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto auto',
                  gap: '0.5rem',
                  alignItems: 'center',
                  padding: '0.35rem 0',
                  borderBottom: '1px solid var(--rule-light)',
                  fontSize: '0.78rem',
                }}
              >
                <span
                  style={{
                    fontFamily: "'Source Serif 4', serif",
                    color: 'var(--ink-2)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {row.planned_task}
                </span>
                <span
                  style={{
                    fontFamily: "'Libre Franklin', sans-serif",
                    fontSize: '0.62rem',
                    color: 'var(--ink-faint)',
                  }}
                >
                  {row.lines_written ?? 0} ln
                </span>
                <span
                  style={{
                    fontSize: '0.62rem',
                    fontFamily: "'Libre Franklin', sans-serif",
                    fontWeight: 600,
                    color: pat.color,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {pat.emoji} {pat.label}
                </span>
              </div>
            )
          })}
        </div>
      )}

      <CoralBadge
        sources={sources}
        query={query}
        executionMs={executionMs}
        cached={cached}
        ttlHours={168}
      />
    </div>
  )
}
