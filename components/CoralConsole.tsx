'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

export default function CoralConsole() {
  const [open, setOpen]       = useState(false)
  const [sql, setSql]         = useState('')
  const [result, setResult]   = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function runQuery() {
    if (!sql.trim()) return
    setLoading(true)
    setResult(null)
    try {
      const res = await fetch('/api/coral/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sql }),
      })
      const json = await res.json()
      setResult(JSON.stringify(json.rows ?? json, null, 2))
    } catch (e) {
      setResult(`Error: ${e}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="coral-console">
      {/* Trigger bar */}
      <button
        className="console-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          {/* Coral icon */}
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
            <circle cx="6" cy="6" r="5" stroke="var(--coral-brand)" strokeWidth="1.5"/>
            <circle cx="6" cy="6" r="2" fill="var(--coral-brand)"/>
          </svg>
          Coral Console
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <span style={{ opacity: 0.5, fontSize: '0.6rem' }}>
            Run any SQL query across your sources
          </span>
          <span>{open ? '▼' : '▲'}</span>
        </span>
      </button>

      {/* Slide-up body */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="console-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
            style={{ overflow: 'hidden' }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
              <textarea
                className="console-input"
                placeholder={`-- Try a cross-source query:\nSELECT * FROM github.repositories\nWHERE owner = 'your-username'\nLIMIT 5`}
                value={sql}
                onChange={(e) => setSql(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) runQuery()
                }}
                rows={3}
                spellCheck={false}
              />

              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <button
                  className="console-run-btn"
                  onClick={runQuery}
                  disabled={loading || !sql.trim()}
                >
                  {loading ? 'Running...' : 'Run Query ↵'}
                </button>
                <span
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.6rem',
                    color: 'rgba(240,232,208,0.35)',
                  }}
                >
                  Ctrl/⌘ + Enter to run
                </span>
              </div>

              {result && (
                <motion.pre
                  className="console-result"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {result}
                </motion.pre>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
