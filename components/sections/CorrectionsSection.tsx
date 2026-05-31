import CoralBadge from '@/components/CoralBadge'

interface CorrectionRow {
  you_said?: string
  when_you_wrote_it?: string
  lines_actually_written?: number
  commits_on_topic?: number
  days_since_commitment?: number
}

interface CorrectionsData {
  rows: CorrectionRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

export default function CorrectionsSection({ data }: { data: CorrectionsData }) {
  const { sources, query, executionMs, cached } = data.meta

  return (
    <div className="col-inner section-corrections">
      <div className="section-header section-header-red">
        Corrections
        <span className="fresh-cached">Weekly</span>
      </div>

      <div className="body-text" style={{ marginBottom: '0.8rem' }}>
        <p>{data.editorial}</p>
      </div>

      {data.rows.length > 0 ? (
        data.rows.map((row, i) => (
          <div key={i} className="correction-block">
            <div className="correction-label">Correction</div>
            <div
              style={{
                fontFamily: "'Source Serif 4', serif",
                fontSize: '0.82rem',
                color: 'var(--ink-2)',
                lineHeight: 1.5,
              }}
            >
              On{' '}
              {row.when_you_wrote_it
                ? new Date(row.when_you_wrote_it).toLocaleDateString('en-US', {
                    month: 'long',
                    day: 'numeric',
                  })
                : 'a prior date'}
              , this publication reported your intention to{' '}
              <em>&ldquo;{row.you_said}&rdquo;</em>.{' '}
              {row.days_since_commitment} days have elapsed.{' '}
              {row.lines_actually_written === 0
                ? 'No related code has been written. We regret the error. Or rather, you do.'
                : `${row.lines_actually_written} lines have been written. Partial progress noted.`}
            </div>
          </div>
        ))
      ) : (
        <div
          className="correction-block"
          style={{ borderColor: 'var(--live-green)' }}
        >
          <div
            className="correction-label"
            style={{ color: 'var(--live-green)' }}
          >
            No Corrections
          </div>
          <div
            style={{
              fontFamily: "'Source Serif 4', serif",
              fontSize: '0.82rem',
              color: 'var(--ink-2)',
            }}
          >
            All stated intentions have been matched by commit history this week.
            This is unusual. Well done.
          </div>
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
