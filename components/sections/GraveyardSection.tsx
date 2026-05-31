import { githubOgImage } from '@/lib/images'
import CoralBadge from '@/components/CoralBadge'

interface GraveyardRow {
  name?: string
  description?: string
  days_abandoned?: number
  hn_mentions_this_week?: number
  stargazers_count?: number
  language?: string
  html_url?: string
  top_signal_title?: string
  revival_score?: number
}

interface GraveyardData {
  rows: GraveyardRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

export default function GraveyardSection({
  data,
  githubUsername,
}: {
  data: GraveyardData
  githubUsername: string
}) {
  const { sources, query, executionMs, cached } = data.meta
  const top = data.rows[0]

  return (
    <div className="col-inner section-graveyard">
      <div className="section-header">
        From the Graveyard
        <span className="fresh-today">Daily</span>
      </div>

      <div className="body-text" style={{ marginBottom: '0.75rem' }}>
        <p>{data.editorial}</p>
      </div>

      {top ? (
        <div className="tombstone">
          {top.revival_score && top.revival_score > 20 && (
            <span className="revival-pill">Revive Now</span>
          )}

          {/* Repo OG image */}
          <img
            src={githubOgImage(githubUsername, top.name ?? '')}
            alt={top.name}
            style={{
              width: '100%',
              aspectRatio: '16/5',
              objectFit: 'cover',
              marginBottom: '0.6rem',
              filter: 'sepia(30%) contrast(0.95) brightness(0.95)',
            }}
            onError={(e) => {
              ;(e.currentTarget as HTMLImageElement).style.display = 'none'
            }}
          />

          <div
            style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: '1.05rem',
              fontWeight: 700,
              color: 'var(--ink)',
              marginBottom: '0.25rem',
            }}
          >
            {top.name}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.3rem', flexWrap: 'wrap' }}>
            <span className="days-badge">{top.days_abandoned}d dormant</span>
            {top.language && <span className="days-badge">{top.language}</span>}
            {top.stargazers_count !== undefined && top.stargazers_count > 0 && (
              <span className="days-badge">★ {top.stargazers_count}</span>
            )}
          </div>

          {top.description && (
            <div className="body-text" style={{ marginBottom: '0.5rem', fontSize: '0.78rem' }}>
              <p>{top.description}</p>
            </div>
          )}

          {/* Revival score bar */}
          {top.revival_score !== undefined && (
            <div style={{ marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.2rem' }}>
                <span className="byline" style={{ marginBottom: 0 }}>Revival signal</span>
                <span className="hn-points">{top.revival_score}</span>
              </div>
              <div className="revival-bar">
                <div className="revival-bar-fill" style={{ width: `${Math.min(top.revival_score, 100)}%` }} />
              </div>
            </div>
          )}

          {/* HN signal */}
          {top.top_signal_title && (
            <div style={{ marginTop: '0.4rem', padding: '0.3rem 0.4rem', background: 'rgba(224,92,42,0.07)', borderLeft: '2px solid var(--coral-brand)' }}>
              <div className="byline" style={{ marginBottom: '0.1rem' }}>HN signal this week</div>
              <div style={{ fontSize: '0.72rem', fontStyle: 'italic', color: 'var(--ink-2)' }}>{top.top_signal_title}</div>
            </div>
          )}

          {top.html_url && (
            <a href={top.html_url} target="_blank" rel="noopener noreferrer"
              style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.65rem', fontFamily: "'Libre Franklin', sans-serif", fontWeight: 700, color: 'var(--coral-brand)', letterSpacing: '0.08em', textDecoration: 'none' }}>
              View on GitHub →
            </a>
          )}
        </div>
      ) : (
        <div className="tombstone">
          <p
            className="body-text"
            style={{ color: 'var(--ink-faint)', fontStyle: 'italic' }}
          >
            All projects are active. No resurrection candidates today.
          </p>
        </div>
      )}

      {/* Other graveyard candidates */}
      {data.rows.slice(1, 3).length > 0 && (
        <div
          style={{
            marginTop: '0.75rem',
            paddingTop: '0.5rem',
            borderTop: '1px solid var(--rule-light)',
          }}
        >
          <div className="byline" style={{ marginBottom: '0.4rem' }}>
            Also watching
          </div>
          {data.rows.slice(1, 3).map((row, i) => (
            <div
              key={i}
              style={{
                padding: '0.3rem 0',
                borderBottom: '1px solid var(--rule-light)',
                fontSize: '0.78rem',
                fontFamily: "'Source Serif 4', serif",
                color: 'var(--ink-2)',
              }}
            >
              <span style={{ fontWeight: 600 }}>{row.name}</span>
              {' '}· {row.days_abandoned}d dormant
            </div>
          ))}
        </div>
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
