'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface StandUpData {
  standup: string
  repos_active: number
  had_commits_yesterday: boolean
  generated_at: string
  meta: { sources: string[]; query: string }
}

export default function StandUpSection({ data }: { data?: StandUpData }) {
  const [copied, setCopied] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [current, setCurrent] = useState(data)

  async function regenerate() {
    setRegenerating(true)
    try {
      const res = await fetch('/api/sections/standup?fresh=1')
      const d = await res.json() as StandUpData
      setCurrent(d)
    } finally {
      setRegenerating(false)
    }
  }

  function copy() {
    if (!current?.standup) return
    navigator.clipboard.writeText(current.standup).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  if (!current) return null

  // Format standup into sections for display
  const lines = current.standup.split('\n').filter(l => l.trim())

  return (
    <div className="col-inner standup-section">
      <div className="section-header" style={{ borderColor: '#1a5c1a', color: '#1a5c1a' }}>
        Daily Stand-Up
        <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 400, color: 'var(--ink-faint)', fontStyle: 'italic' }}>
            {current.repos_active} active repos
          </span>
          <motion.button
            className="standup-copy-btn"
            onClick={copy}
            whileTap={{ scale: 0.94 }}
            animate={{ background: copied ? '#1a5c1a' : 'var(--surface-2)' }}
          >
            <AnimatePresence mode="wait">
              {copied
                ? <motion.span key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>✓ Copied!</motion.span>
                : <motion.span key="copy" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>📋 Copy</motion.span>
              }
            </AnimatePresence>
          </motion.button>
        </div>
      </div>

      {/* Standup text */}
      <div className="standup-body">
        {lines.map((line, i) => {
          const isHeader = line.endsWith(':') || line.endsWith('I:') || line.endsWith('to:')
          const isBullet = line.startsWith('•') || line.startsWith('-') || line.startsWith('*')
          return (
            <motion.div
              key={i}
              className={`standup-line${isHeader ? ' standup-header' : ''}${isBullet ? ' standup-bullet' : ''}`}
              initial={{ opacity: 0, x: -4 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2, delay: i * 0.04 }}
            >
              {line}
            </motion.div>
          )
        })}
      </div>

      {/* Footer */}
      <div className="standup-footer">
        <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.5rem', color: 'var(--ink-faint)' }}>
          {new Date(current.generated_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}
        </span>
        <button className="standup-regen-btn" onClick={regenerate} disabled={regenerating}>
          {regenerating ? '◌ Refreshing...' : '↺ Regenerate'}
        </button>
      </div>
    </div>
  )
}
