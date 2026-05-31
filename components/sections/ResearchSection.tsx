'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface ResearchRow {
  paper: string
  arxiv_url: string
  summary?: string
  github_impl?: string | null
  impl_repo?: string | null
  impl_stars?: number
  language?: string | null
  yt_search_url?: string
  yt_channels?: string[]
}

interface ResearchData {
  rows: ResearchRow[]
  is_mock: boolean
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

const LANG_COLOR: Record<string, string> = {
  Python: '#3572A5', TypeScript: '#3178c6', JavaScript: '#f7df1e',
  Jupyter: '#DA5B0B', C: '#555', 'C++': '#f34b7d', Rust: '#dea584',
}

function PaperCard({ row, idx }: { row: ResearchRow; idx: number }) {
  const [open, setOpen] = useState(false)
  const langColor = LANG_COLOR[row.language ?? ''] ?? '#888'

  return (
    <motion.div layout className="research-card"
      onHoverStart={() => setOpen(true)} onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, boxShadow: open ? 'var(--card-shadow-hover)' : 'var(--card-shadow)' }}
      transition={{ duration: 0.22, delay: idx * 0.05 }}>

      {/* Paper title */}
      <a href={row.arxiv_url} target="_blank" rel="noopener noreferrer" className="research-title">
        {row.paper}
      </a>

      {/* Source badges */}
      <div className="research-sources">
        <span className="research-src research-src-arxiv">arXiv</span>
        {row.github_impl && <span className="research-src research-src-github">GitHub</span>}
        {row.yt_search_url && <span className="research-src research-src-yt">YouTube</span>}
        {row.language && (
          <span className="research-src" style={{ color: langColor, background: `${langColor}18` }}>
            {row.language}
          </span>
        )}
      </div>

      {/* Hover expand */}
      <AnimatePresence>
        {open && (
          <motion.div layout key="expand" className="research-expand"
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }} style={{ overflow: 'hidden' }}>

            {row.summary && (
              <p className="research-summary">{row.summary.slice(0, 180)}...</p>
            )}

            <div className="research-links">
              <a href={row.arxiv_url} target="_blank" rel="noopener noreferrer" className="research-link research-link-arxiv">
                📄 Read Paper
              </a>
              {row.github_impl && (
                <a href={row.github_impl} target="_blank" rel="noopener noreferrer" className="research-link research-link-github">
                  ⚡ {row.impl_repo?.split('/')[1] ?? 'Implementation'}{row.impl_stars ? ` · ★${row.impl_stars}` : ''}
                </a>
              )}
              {row.yt_search_url && (
                <a href={row.yt_search_url} target="_blank" rel="noopener noreferrer" className="research-link research-link-yt">
                  ▶ Watch Explanation
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function ResearchSection({ data }: { data?: ResearchData }) {
  if (!data?.rows.length) return null

  const withImpl = data.rows.filter(r => r.github_impl).length

  return (
    <div className="col-inner research-section">
      <div className="section-header" style={{ borderColor: '#7b2d8b', color: '#7b2d8b' }}>
        Research Radar
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(123,45,139,0.1)', color: '#7b2d8b', padding: '0.06rem 0.35rem', borderRadius: '3px' }}>
            arXiv × GitHub × YouTube
          </span>
          {withImpl > 0 && (
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(22,196,71,0.1)', color: 'var(--live-green)', padding: '0.06rem 0.35rem', borderRadius: '3px' }}>
              {withImpl} with impl
            </span>
          )}
        </div>
      </div>

      <div className="research-grid">
        {data.rows.slice(0, 6).map((r, i) => <PaperCard key={r.arxiv_url ?? i} row={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={6} viaCoral={data.meta.via_coral} />
    </div>
  )
}
