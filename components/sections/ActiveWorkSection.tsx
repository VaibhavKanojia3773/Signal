'use client'

import { motion, AnimatePresence, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { useState } from 'react'
import CoralBadge from '@/components/CoralBadge'

interface ActiveRow {
  repo_name: string
  commits_this_week: number
  lines_added: number
  lines_removed?: number
  last_push: string
  latest_commit: string
  description?: string
  language?: string | null
  stars?: number
  sparkline?: number[]
  html_url?: string
}

interface ActiveData {
  rows: ActiveRow[]
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean; via_coral?: boolean }
}

const LANG_COLOR: Record<string, string> = {
  TypeScript: '#3178c6', JavaScript: '#f7df1e', Python: '#3572A5',
  Rust: '#dea584', Go: '#00ADD8', Java: '#b07219', CSS: '#563d7c',
  HTML: '#e34c26', Shell: '#89e051', C: '#555', 'C++': '#f34b7d',
  Jupyter: '#DA5B0B', Vue: '#41b883', Svelte: '#ff3e00',
}

function CommitBars({ data }: { data: number[] }) {
  const max = Math.max(...data, 1)
  const DAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
  const today = new Date().getDay()
  // Rotate so today is last bar
  const offset = (today + 1) % 7

  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '2px', height: '28px' }}>
      {data.map((v, i) => {
        const dayIdx = (i + offset) % 7
        const isToday = dayIdx === today % 7
        const pct = v > 0 ? Math.max(0.15, v / max) : 0
        return (
          <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
            <div style={{
              width: '8px', height: `${pct * 20}px`,
              background: isToday ? 'var(--signal)' : v > 0 ? 'var(--teal)' : 'var(--rule)',
              borderRadius: '2px 2px 0 0', minHeight: v > 0 ? '3px' : '0',
              transition: 'height 0.3s ease',
            }} />
            <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.4rem', color: 'var(--ink-faint)', lineHeight: 1 }}>
              {DAYS[dayIdx]}
            </span>
          </div>
        )
      })}
    </div>
  )
}

function RepoCard({ row, idx }: { row: ActiveRow; idx: number }) {
  const [open, setOpen] = useState(false)
  const langColor = LANG_COLOR[row.language ?? ''] ?? '#888'

  // 3D tilt
  const mx = useMotionValue(0), my = useMotionValue(0)
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [4, -4]), { stiffness: 400, damping: 40 })
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-4, 4]), { stiffness: 400, damping: 40 })

  const timeAgo = (() => {
    const m = Math.round((Date.now() - new Date(row.last_push).getTime()) / 60000)
    if (m < 60) return `${m}m ago`
    if (m < 1440) return `${Math.round(m / 60)}h ago`
    return `${Math.round(m / 1440)}d ago`
  })()

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }

  return (
    <motion.div
      layout
      className="aw-card"
      style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
      onMouseMove={onMouseMove}
      onMouseLeave={() => { mx.set(0); my.set(0) }}
      onHoverStart={() => setOpen(true)}
      onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: open ? -3 : 0, boxShadow: open ? 'var(--card-shadow-hover)' : 'var(--card-shadow)' }}
      transition={{ duration: 0.22, delay: idx * 0.04 }}
    >
      {/* Header: repo name + language pill */}
      <div className="aw-card-header">
        <div className="aw-repo-name">{row.repo_name}</div>
        {row.language && (
          <span className="aw-lang" style={{ background: `${langColor}18`, color: langColor }}>
            {row.language}
          </span>
        )}
      </div>

      {/* Latest commit message */}
      <div className="aw-commit-msg">{row.latest_commit || 'No message'}</div>

      {/* Stats row: time + commits + commit bars */}
      <div className="aw-meta-row">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
          <span className="aw-time">{timeAgo}</span>
          <span className="aw-commits">{row.commits_this_week} commit{row.commits_this_week !== 1 ? 's' : ''}</span>
        </div>
        {row.sparkline && <CommitBars data={row.sparkline} />}
      </div>

      {/* Hover expand */}
      <AnimatePresence>
        {open && (
          <motion.div layout key="expand"
            initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.18 }}
            style={{ overflow: 'hidden' }}>
            <div className="aw-expand-row">
              {row.description && <p className="aw-description">{row.description}</p>}
              <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginTop: '0.3rem' }}>
                {(row.stars ?? 0) > 0 && <span className="aw-stat">★ {row.stars}</span>}
              </div>
              <a href={row.html_url ?? `https://github.com/VaibhavKanojia3773/${row.repo_name}`}
                target="_blank" rel="noopener noreferrer" className="aw-link">
                View on GitHub →
              </a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function ActiveWorkSection({ data }: { data?: ActiveData }) {
  if (!data?.rows.length) return (
    <div className="col-inner">
      <div className="section-header section-header-navy">
        Active Work
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.52rem', fontWeight: 400, color: 'var(--ink-faint)' }}>14 days</span>
      </div>
      <p style={{ fontFamily: 'Inter, sans-serif', fontSize: '0.8rem', color: 'var(--ink-faint)', fontStyle: 'italic' }}>
        No commits in the last 14 days. Push something!
      </p>
    </div>
  )

  return (
    <div className="col-inner" style={{ perspective: '800px' }}>
      <div className="section-header section-header-navy">
        Active Work
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.52rem', fontWeight: 400, color: 'var(--ink-faint)' }}>
          14 days · hover for 3D
        </span>
      </div>

      {/* 2-column card grid */}
      <div className="aw-grid">
        {data.rows.map((r, i) => <RepoCard key={r.repo_name} row={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query}
        executionMs={data.meta.executionMs} cached={data.meta.cached} ttlHours={1} viaCoral={data.meta.via_coral} />
    </div>
  )
}
