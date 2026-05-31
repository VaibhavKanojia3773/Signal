'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface DevToRow {
  id: number
  title: string
  description: string
  url: string
  reading_time: number
  reactions: number
  comments: number
  published_at: string
  author: string
  author_username: string
  author_avatar: string
  tags: string[]
  hn_points?: number
  hn_url?: string | null
  cross_platform?: boolean
}

interface DevToData {
  rows: DevToRow[]
  is_mock: boolean
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

function ArticleCard({ row, idx }: { row: DevToRow; idx: number }) {
  const [open, setOpen] = useState(false)
  const timeAgo = (() => {
    const m = Math.round((Date.now() - new Date(row.published_at).getTime()) / 60000)
    if (m < 60) return `${m}m ago`
    if (m < 1440) return `${Math.round(m / 60)}h ago`
    return `${Math.round(m / 1440)}d ago`
  })()

  return (
    <motion.div layout className="devto-card"
      onHoverStart={() => setOpen(true)} onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: idx * 0.04 }}>

      <div className="devto-row">
        <div className="devto-body">
          <a href={row.url} target="_blank" rel="noopener noreferrer" className="devto-title">{row.title}</a>
          <div className="devto-meta">
            <span className="devto-author">{row.author}</span>
            <span className="devto-time">{timeAgo}</span>
            <span className="devto-read">{row.reading_time}m read</span>
          </div>
        </div>
        <div className="devto-stats">
          <span className="devto-stat">❤ {row.reactions}</span>
          {row.cross_platform && row.hn_points && row.hn_points > 0 && (
            <span className="devto-stat devto-stat-hn">HN {row.hn_points}</span>
          )}
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div layout key="expand" initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }} style={{ overflow: 'hidden' }}>
            <div className="devto-expand">
              {row.description && <p className="devto-desc">{row.description}</p>}
              <div className="devto-tags">
                {row.tags.map(t => <span key={t} className="so-tag">#{t}</span>)}
              </div>
              <div className="devto-actions">
                <a href={row.url} target="_blank" rel="noopener noreferrer" className="dep-link">Read on Dev.to →</a>
                {row.hn_url && (
                  <a href={row.hn_url} target="_blank" rel="noopener noreferrer" className="dep-link">HN Discussion ↗</a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function DevToSection({ data }: { data?: DevToData }) {
  if (!data?.rows.length) return null

  const crossPlatform = data.rows.filter(r => r.cross_platform).length

  return (
    <div className="col-inner">
      <div className="section-header" style={{ borderColor: '#08090a', color: '#08090a' }}>
        Dev Community
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          {crossPlatform > 0 && (
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(224,92,42,0.1)', color: 'var(--signal)', padding: '0.06rem 0.3rem', borderRadius: '3px' }}>
              {crossPlatform} also on HN
            </span>
          )}
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', color: 'var(--ink-faint)', fontStyle: 'italic' }}>Dev.to × HN</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
        {data.rows.slice(0, 6).map((r, i) => <ArticleCard key={r.id} row={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={2} viaCoral={data.meta.via_coral} />
    </div>
  )
}
