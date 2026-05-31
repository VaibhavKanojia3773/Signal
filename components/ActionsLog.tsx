'use client'

import { useEffect, useState } from 'react'
import type { StoredAction } from '@/lib/memory'

const TYPE_LABELS: Record<string, { label: string; icon: string; color: string }> = {
  github_issue:   { label: 'GitHub Issue',    icon: '◆', color: 'var(--ink-2)' },
  notion_entry:   { label: 'Notion Entry',    icon: '◈', color: 'var(--navy)' },
  calendar_block: { label: 'Calendar Block',  icon: '◉', color: 'var(--live-green)' },
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
}

export default function ActionsLog() {
  const [actions, setActions] = useState<StoredAction[]>([])
  const [loading, setLoading] = useState(true)
  const [showAll, setShowAll] = useState(false)

  useEffect(() => {
    fetch(`/api/agent/actions${showAll ? '?all=true' : ''}`)
      .then(r => r.json())
      .then((d: { actions?: StoredAction[] }) => { setActions(d.actions ?? []); setLoading(false) })
      .catch(() => setLoading(false))
  }, [showAll])

  if (loading) return null
  if (!actions.length && !showAll) return null

  return (
    <div className="actions-log-section">
      <div className="section-header section-header-coral">
        Agent Actions
        <span style={{ fontWeight: 400, fontSize: '0.55rem', letterSpacing: '0.1em' }}>
          {showAll ? 'all time' : 'today'}
        </span>
      </div>

      {actions.length === 0 ? (
        <p className="body-text" style={{ color: 'var(--ink-faint)', fontStyle: 'italic', fontSize: '0.8rem' }}>
          No agent actions yet today. Ask your First Mate a question to trigger investigations.
        </p>
      ) : (
        <div className="actions-log-list">
          {actions.map(a => {
            const meta = TYPE_LABELS[a.type] ?? { label: a.type, icon: '◇', color: 'var(--ink-faint)' }
            return (
              <div key={a.id} className={`action-row ${a.success ? '' : 'action-row-local'}`}>
                <span className="action-time">{fmtTime(a.timestamp)}</span>
                <span className="action-icon" style={{ color: meta.color }}>{meta.icon}</span>
                <div className="action-body">
                  <span className="action-type-label">{meta.label}</span>
                  <span className="action-title">{a.title}</span>
                  {a.error && (
                    <span className="action-note">{a.error.includes('logged locally') ? 'logged locally' : '⚠ error'}</span>
                  )}
                  {!!(a.details.url ?? a.details.html_url) && (
                    <a
                      href={String(a.details.url ?? a.details.html_url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="action-link"
                    >
                      view →
                    </a>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <button
        className="agent-clear-btn"
        onClick={() => setShowAll(v => !v)}
        style={{ marginTop: '0.5rem' }}
      >
        {showAll ? 'show today only' : 'show all time'}
      </button>
    </div>
  )
}
