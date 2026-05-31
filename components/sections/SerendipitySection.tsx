import CoralBadge from '@/components/CoralBadge'
import { githubOgImage, extractGithubRepo } from '@/lib/images'

interface SerendipityRow {
  your_repo?: string
  world_happening?: string
  academic_backing?: string
  signal_strength?: number
  months_since_you_touched_it?: number
  url?: string
}

interface SerendipityData {
  rows: SerendipityRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean }
}

export default function SerendipitySection({ data, githubUsername }: { data: SerendipityData; githubUsername: string }) {
  const { sources, query, executionMs, cached } = data.meta
  const top = data.rows[0]

  const repoImage = top?.your_repo
    ? githubOgImage(githubUsername, top.your_repo)
    : null

  return (
    <div
      className="serendipity-wrap"
      style={{ margin: '0' }}
    >
      <div className="newspaper-container" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: repoImage ? '1fr 1fr' : '1fr',
            gap: '2rem',
            alignItems: 'start',
          }}
        >
          {/* Left: editorial */}
          <div>
            <div className="section-header section-header-navy" style={{ marginBottom: '0.9rem' }}>
              ✦ Today&rsquo;s Connection
              <span className="fresh-today">Daily</span>
            </div>

            <h2 className="headline-lg" style={{ marginBottom: '0.6rem' }}>
              {top?.world_happening ?? 'No unexpected connections today'}
            </h2>

            <div className="body-text drop-cap">
              <p>{data.editorial}</p>
            </div>

            {top && (
              <div
                style={{
                  marginTop: '0.9rem',
                  paddingTop: '0.7rem',
                  borderTop: '1px solid rgba(26,48,96,0.15)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '1.5rem',
                }}
              >
                {top.your_repo && (
                  <div>
                    <div className="byline">Your repo</div>
                    <div
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontWeight: 700,
                        color: 'var(--navy)',
                        fontSize: '0.88rem',
                      }}
                    >
                      {top.your_repo}
                    </div>
                  </div>
                )}
                {top.months_since_you_touched_it && (
                  <div>
                    <div className="byline">Last touched</div>
                    <div
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontWeight: 700,
                        color: 'var(--ink)',
                        fontSize: '0.88rem',
                      }}
                    >
                      {top.months_since_you_touched_it} days ago
                    </div>
                  </div>
                )}
                {top.signal_strength && (
                  <div>
                    <div className="byline">Signal strength</div>
                    <div
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontWeight: 700,
                        color: 'var(--coral-brand)',
                        fontSize: '0.88rem',
                      }}
                    >
                      {top.signal_strength} pts
                    </div>
                  </div>
                )}
              </div>
            )}

            {top?.academic_backing && (
              <blockquote className="pull-quote" style={{ marginTop: '0.9rem' }}>
                &ldquo;{top.academic_backing}&rdquo;
              </blockquote>
            )}

            <CoralBadge
              sources={sources}
              query={query}
              executionMs={executionMs}
              cached={cached}
              ttlHours={24}
            />
          </div>

          {/* Right: repo image */}
          {repoImage && (
            <div>
              <img
                src={repoImage}
                alt={top?.your_repo}
                style={{
                  width: '100%',
                  borderRadius: 0,
                  filter: 'sepia(15%) contrast(1.04)',
                }}
                onError={(e) => {
                  ;(e.currentTarget as HTMLImageElement).style.display = 'none'
                }}
              />
              <p className="photo-caption" style={{ marginTop: '0.4rem' }}>
                {top?.your_repo} — your abandoned project at the center of today&rsquo;s connection
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
