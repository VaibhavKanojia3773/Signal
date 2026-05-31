'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import CoralBadge from '@/components/CoralBadge'

interface SORow {
  your_issue?: string
  issue_url?: string | null
  so_title?: string | null
  so_url?: string
  so_score?: number
  answer_count?: number
  is_answered?: boolean
  so_tags?: string[]
  has_answer?: boolean
  issue_opened?: string | null
  labels?: string[]
}

interface SOData {
  rows: SORow[]
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

function IssueRow({ row, idx }: { row: SORow; idx: number }) {
  const [open, setOpen] = useState(false)

  return (
    <motion.div layout className="so-row"
      onHoverStart={() => setOpen(true)} onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, delay: idx * 0.05 }}>

      <div className="so-row-main">
        <span className={`so-answered-dot ${row.has_answer ? 'so-dot-yes' : 'so-dot-no'}`} title={row.has_answer ? 'Answer found' : 'No answer yet'} />
        <div className="so-issue-body">
          {row.issue_url
            ? <a href={row.issue_url} target="_blank" rel="noopener noreferrer" className="so-issue-title">{row.your_issue}</a>
            : <span className="so-issue-title">{row.your_issue}</span>
          }
          {row.so_title && (
            <a href={row.so_url} target="_blank" rel="noopener noreferrer" className="so-answer-title">
              ↳ {row.so_title?.slice(0, 70)}
            </a>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
          {(row.so_score ?? 0) > 0 && <span className="so-score">{row.so_score}</span>}
          {(row.answer_count ?? 0) > 0 && <span className="so-answers">{row.answer_count} ans</span>}
        </div>
      </div>

      <AnimatePresence>
        {open && (row.so_tags?.length || row.labels?.length) && (
          <motion.div layout key="expand" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.15 }} style={{ overflow: 'hidden' }}>
            <div className="so-expand">
              {row.so_tags?.map(t => <span key={t} className="so-tag">{t}</span>)}
              {row.so_url && (
                <a href={row.so_url} target="_blank" rel="noopener noreferrer" className="dep-link" style={{ marginLeft: 'auto' }}>
                  View on SO →
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function StackOverflowSection({ data }: { data?: SOData }) {
  if (!data?.rows.length) return null

  const answered = data.rows.filter(r => r.has_answer).length

  return (
    <div className="col-inner">
      <div className="section-header" style={{ borderColor: '#f48024', color: '#f48024' }}>
        Issues × Stack Overflow
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(244,128,36,0.1)', color: '#f48024', padding: '0.06rem 0.35rem', borderRadius: '3px' }}>
          {answered}/{data.rows.length} solved
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
        {data.rows.map((r, i) => <IssueRow key={i} row={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={6} viaCoral={data.meta.via_coral} />
    </div>
  )
}
