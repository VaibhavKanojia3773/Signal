'use client'

import { useState } from 'react'
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'
import { seededPhoto } from '@/lib/images'

interface BreakingRow {
  title: string
  url: string
  points: number
  num_comments: number
  window_status: string
  hn_id?: string
}

interface BreakingSectionData {
  rows: BreakingRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean; via_coral?: boolean }
}

const STATUS: Record<string, { color: string; bg: string; label: string }> = {
  BREAKING:    { color: '#c41e1e', bg: 'rgba(196,30,30,0.1)',  label: 'Breaking' },
  RISING:      { color: '#e05c2a', bg: 'rgba(224,92,42,0.1)',  label: 'Rising' },
  ESTABLISHED: { color: '#1a3060', bg: 'rgba(26,48,96,0.1)',   label: 'Established' },
}

// ── Single news card with Awwwards-level hover expand ─────────────────────────

function NewsCard({ row, big = false, idx }: { row: BreakingRow; big?: boolean; idx: number }) {
  const [hovered, setHovered] = useState(false)
  const hnUrl = `https://news.ycombinator.com/item?id=${row.hn_id ?? ''}`
  const st = STATUS[row.window_status] ?? { color: 'var(--ink-faint)', bg: 'rgba(42,26,8,0.07)', label: row.window_status }
  const img = seededPhoto(row.title, big ? 800 : 480, big ? 220 : 160)

  // Subtle 3D tilt — Awwwards signature
  const mx = useMotionValue(0), my = useMotionValue(0)
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [3, -3]), { stiffness: 400, damping: 40 })
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-3, 3]), { stiffness: 400, damping: 40 })

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  function onMouseLeave() { mx.set(0); my.set(0) }

  return (
    <motion.div
      layout
      className={`nc-card${big ? ' nc-card-big' : ''}`}
      style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: hovered ? -4 : 0, boxShadow: hovered ? '0 22px 48px rgba(42,20,8,0.22)' : '0 2px 8px rgba(42,20,8,0.1)' }}
      transition={{ duration: 0.22, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* Photo with parallax */}
      <div className="nc-photo">
        <motion.img
          src={img} alt="" className="nc-img" loading="lazy"
          animate={{ scale: hovered ? 1.06 : 1 }}
          transition={{ duration: 0.45, ease: [0.4, 0, 0.2, 1] }}
        />
        {/* Score — always visible */}
        <span className="nc-score" style={{ color: st.color, background: st.bg }}>
          ▲ {row.points}
        </span>
        {/* Status badge */}
        <span className="nc-status" style={{ color: st.color, borderColor: `${st.color}50`, background: 'rgba(244,238,216,0.9)' }}>
          {st.label}
        </span>
        {/* Dark overlay on hover */}
        <motion.div
          className="nc-overlay"
          animate={{ opacity: hovered ? 1 : 0 }}
          transition={{ duration: 0.2 }}
        />
      </div>

      {/* Card body */}
      <div className="nc-body">
        <a href={row.url} target="_blank" rel="noopener noreferrer" className="nc-title">
          {row.title}
        </a>

        {/* Expanded reveal — significantly bigger */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              layout
              key="expand"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
              style={{ overflow: 'hidden' }}
            >
              <div className="nc-divider" />
              <div className="nc-meta-row">
                <span className="nc-domain">
                  {(() => { try { return new URL(row.url).hostname.replace('www.', '') } catch { return '' } })()}
                </span>
                <span className="nc-comments">{row.num_comments} comments</span>
              </div>
              <div className="nc-actions">
                <a href={row.url} target="_blank" rel="noopener noreferrer" className="nc-btn nc-btn-primary">
                  Read Article →
                </a>
                <a href={hnUrl} target="_blank" rel="noopener noreferrer" className="nc-btn nc-btn-hn">
                  HN Discussion ↗
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

// ── Section ───────────────────────────────────────────────────────────────────

export default function BreakingSection({ data }: { data: BreakingSectionData }) {
  const { sources, query, executionMs, cached } = data.meta
  const rows = data.rows

  if (!rows.length) {
    return (
      <div className="col-inner section-breaking">
        <div className="section-header section-header-red">Breaking</div>
        <p className="body-text" style={{ color: 'var(--ink-faint)' }}>No signals detected.</p>
      </div>
    )
  }

  return (
    <div className="section-breaking" style={{ padding: '0.75rem 1.5rem 0', perspective: '1200px' }}>
      <div className="section-header section-header-red" style={{ marginBottom: '0.75rem' }}>
        Breaking
        <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: '0.52rem', fontWeight: 400, letterSpacing: '0.08em', fontStyle: 'italic', color: 'var(--ink-faint)' }}>
          hover to expand
        </span>
      </div>

      <p className="body-text" style={{ fontSize: '0.78rem', marginBottom: '0.85rem', fontStyle: 'italic', color: 'var(--ink-2)' }}>
        {data.editorial}
      </p>

      {/* Hero card — full width */}
      <div style={{ marginBottom: '0.7rem' }}>
        <NewsCard row={rows[0]} big idx={0} />
      </div>

      {/* All remaining stories in 3-col grid */}
      {rows.length > 1 && (
        <div className="nc-grid-3" style={{ marginBottom: '0.5rem' }}>
          {rows.slice(1, 7).map((r, i) => <NewsCard key={r.hn_id ?? i} row={r} idx={i + 1} />)}
        </div>
      )}

      <div style={{ paddingTop: '0.6rem', paddingBottom: '0.5rem' }}>
        <CoralBadge sources={sources} query={query} executionMs={executionMs} cached={cached} ttlHours={2} />
      </div>
    </div>
  )
}
