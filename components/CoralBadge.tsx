'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface CoralBadgeProps {
  sources: string[]
  query: string
  executionMs?: number
  cached?: boolean
  ttlHours?: number
  viaCoral?: boolean
}

export default function CoralBadge({
  sources, query, executionMs, cached = false, viaCoral,
}: CoralBadgeProps) {
  const [open, setOpen] = useState(false)

  const isReal = viaCoral === true
  const needsSource = query.toLowerCase().includes('source not connected') || query.toLowerCase().includes('coral source add')
  const notInstalled = query.toLowerCase().includes('not installed') || query.toLowerCase().includes('not found')

  const label = isReal
    ? '🪸 Coral SQL'
    : needsSource
      ? '⚡ Connect source'
      : notInstalled
        ? '⚠ Coral not installed'
        : '○ Direct API'

  const labelColor = isReal ? 'var(--teal)' : needsSource ? 'var(--gold)' : 'var(--ink-faint)'
  const bg = isReal ? 'var(--teal-bg)' : needsSource ? 'rgba(212,144,10,0.08)' : 'rgba(0,0,0,0.03)'

  return (
    <div style={{ marginTop: '0.75rem' }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%', textAlign: 'left', border: 'none', cursor: 'pointer',
          display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap',
          padding: '0.3rem 0.5rem', borderRadius: '5px', background: bg,
        }}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill={isReal ? 'var(--teal)' : 'var(--ink-faint)'}>
          <circle cx="5" cy="5" r="4" stroke="currentColor" strokeWidth="1.2" fill="none"/>
          <circle cx="5" cy="5" r="1.5"/>
        </svg>

        {sources.filter(s => s !== 'mock').map(s => (
          <span key={s} style={{
            fontFamily: "'Space Grotesk', monospace", fontSize: '0.52rem', fontWeight: 600,
            padding: '0.06rem 0.35rem', borderRadius: '3px',
            background: isReal ? 'rgba(0,180,200,0.12)' : 'rgba(0,0,0,0.06)',
            color: isReal ? 'var(--teal)' : 'var(--ink-faint)',
          }}>
            {s}
          </span>
        ))}

        <span style={{
          fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700,
          letterSpacing: '0.1em', textTransform: 'uppercase', color: labelColor,
        }}>
          {label}
        </span>

        {executionMs !== undefined && executionMs > 0 && isReal && (
          <span style={{ fontSize: '0.5rem', color: 'var(--teal)', marginLeft: 'auto', opacity: 0.7 }}>
            {executionMs}ms
          </span>
        )}
        {cached && (
          <span style={{ fontSize: '0.48rem', color: 'var(--ink-faint)', fontStyle: 'italic' }}>cached</span>
        )}
        <span style={{ fontSize: '0.5rem', color: 'var(--ink-faint)', marginLeft: 'auto' }}>
          {open ? '▲' : '▼'} sql
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
            style={{ overflow: 'hidden' }}>
            <pre className="sql-drawer" style={{
              background: isReal ? 'rgba(0,180,200,0.04)' : 'rgba(0,0,0,0.03)',
              borderLeft: `2px solid ${isReal ? 'var(--teal)' : 'var(--rule-strong)'}`,
            }}>
              {query.trim()}
            </pre>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
