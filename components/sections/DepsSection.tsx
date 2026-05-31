'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import CoralBadge from '@/components/CoralBadge'

interface DepRow {
  package: string
  latest_version?: string
  weekly_downloads?: number
  deprecated?: boolean
  description?: string
  homepage?: string | null
  hn_mentions_week?: number
  top_hn_score?: number
  top_hn_story?: string | null
  top_hn_url?: string | null
  trend?: 'hot' | 'active' | 'quiet'
  last_publish?: string
}

interface DepsData {
  rows: DepRow[]
  packages: string[]
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

function fmt(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`
  return String(n)
}

function DepCard({ dep, idx }: { dep: DepRow; idx: number }) {
  const [open, setOpen] = useState(false)
  const trend = dep.trend ?? 'quiet'
  const trendColor = trend === 'hot' ? '#e63946' : trend === 'active' ? '#d4900a' : '#9999a0'

  return (
    <motion.div layout className="dep-card"
      onHoverStart={() => setOpen(true)} onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: idx * 0.04 }}>

      <div className="dep-card-header">
        <span className="dep-name">{dep.package}</span>
        <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
          {dep.deprecated && <span className="dep-badge dep-badge-deprecated">deprecated</span>}
          {dep.latest_version && <span className="dep-badge dep-badge-version">v{dep.latest_version}</span>}
        </div>
      </div>

      <div className="dep-stats">
        {dep.weekly_downloads !== undefined && dep.weekly_downloads > 0 && (
          <span className="dep-stat">↓ {fmt(dep.weekly_downloads)}/wk</span>
        )}
        {(dep.hn_mentions_week ?? 0) > 0 && (
          <span className="dep-stat dep-stat-hn" style={{ color: trendColor }}>
            {dep.hn_mentions_week} HN {trend === 'hot' ? '🔥' : ''}
          </span>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div layout key="expand" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.16 }} style={{ overflow: 'hidden' }}>
            <div className="dep-expand">
              {dep.description && <p className="dep-desc">{dep.description.slice(0, 120)}</p>}
              {dep.top_hn_story && (
                <a href={dep.top_hn_url ?? '#'} target="_blank" rel="noopener noreferrer" className="dep-hn-story">
                  💬 {dep.top_hn_story.slice(0, 80)}... · {dep.top_hn_score}pts
                </a>
              )}
              <div style={{ display: 'flex', gap: '0.35rem', marginTop: '0.3rem' }}>
                <a href={`https://www.npmjs.com/package/${dep.package}`} target="_blank" rel="noopener noreferrer" className="dep-link">npm →</a>
                {dep.homepage && <a href={dep.homepage} target="_blank" rel="noopener noreferrer" className="dep-link">docs →</a>}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function DepsSection({ data }: { data?: DepsData }) {
  if (!data?.rows.length) return null

  const hot = data.rows.filter(r => r.trend === 'hot').length
  const deprecated = data.rows.filter(r => r.deprecated).length

  return (
    <div className="col-inner">
      <div className="section-header" style={{ borderColor: '#d4900a', color: '#d4900a' }}>
        Stack Health
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          {hot > 0 && <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(230,57,70,0.1)', color: '#e63946', padding: '0.06rem 0.3rem', borderRadius: '3px' }}>🔥 {hot} hot</span>}
          {deprecated > 0 && <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(212,144,10,0.1)', color: '#d4900a', padding: '0.06rem 0.3rem', borderRadius: '3px' }}>⚠ {deprecated} deprecated</span>}
        </div>
      </div>

      <div className="dep-grid">
        {data.rows.map((r, i) => r && <DepCard key={r.package} dep={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={3} viaCoral={data.meta.via_coral} />
    </div>
  )
}
