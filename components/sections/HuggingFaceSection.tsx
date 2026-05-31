'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface HFRow {
  model_id: string
  author: string
  name: string
  downloads: number
  downloads_fmt: string
  likes: number
  pipeline: string
  tags: string[]
  last_modified: string
  hf_url: string
  hn_title?: string | null
  hn_url?: string | null
  hn_points?: number
}

interface HFData {
  rows: HFRow[]
  is_mock: boolean
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

const PIPELINE_COLORS: Record<string, string> = {
  'Text Gen': '#7b2d8b', 'Embeddings': '#0d3b8c', 'Image Gen': '#c05000',
  'Classification': '#1a5c1a', 'Q&A': '#d4900a', 'VQA': '#8b1a6b',
  'NER': '#1a3060', 'ASR': '#8b4513', 'Translation': '#2d6a8b',
  'Summarization': '#5c1a5c', 'Feature Ext': '#555', 'Fill Mask': '#3a6b3a',
}

function ModelCard({ row, idx }: { row: HFRow; idx: number }) {
  const [open, setOpen] = useState(false)
  const tagColor = PIPELINE_COLORS[row.pipeline] ?? '#666'

  return (
    <motion.div layout className="hf-card"
      onHoverStart={() => setOpen(true)} onHoverEnd={() => setOpen(false)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0, boxShadow: open ? 'var(--card-shadow-hover)' : 'var(--card-shadow)' }}
      transition={{ duration: 0.2, delay: idx * 0.04 }}>

      <div className="hf-card-header">
        <div className="hf-model-name">{row.name}</div>
        <span className="hf-pipeline" style={{ color: tagColor, background: `${tagColor}12` }}>{row.pipeline}</span>
      </div>

      <div className="hf-author">by {row.author}</div>

      <div className="hf-stats">
        <span className="hf-stat">↓ {row.downloads_fmt}</span>
        <span className="hf-stat">♥ {row.likes}</span>
        {row.hn_points && row.hn_points > 0 && (
          <span className="hf-stat hf-stat-hn">HN {row.hn_points}pts</span>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div layout key="expand" initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }} style={{ overflow: 'hidden' }}>
            <div className="hf-expand">
              {row.tags.slice(0, 5).map(t => (
                <span key={t} className="hf-tag">{t}</span>
              ))}
              {row.hn_title && row.hn_url && (
                <a href={row.hn_url} target="_blank" rel="noopener noreferrer" className="hf-hn-story">
                  💬 {row.hn_title.slice(0, 70)}...
                </a>
              )}
              <div className="hf-links">
                <a href={row.hf_url} target="_blank" rel="noopener noreferrer" className="hf-link hf-link-main">
                  🤗 View Model
                </a>
                <a href={`https://huggingface.co/${row.model_id}/tree/main`} target="_blank" rel="noopener noreferrer" className="hf-link">
                  Files →
                </a>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function HuggingFaceSection({ data }: { data?: HFData }) {
  if (!data?.rows.length) return null

  const crossPlatform = data.rows.filter(r => (r.hn_points ?? 0) > 0).length

  return (
    <div className="col-inner hf-section">
      <div className="section-header" style={{ borderColor: '#ffbd00', color: '#8b6500' }}>
        🤗 HuggingFace Trending
        <div style={{ display: 'flex', gap: '0.35rem' }}>
          {crossPlatform > 0 && (
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 700, background: 'rgba(224,92,42,0.1)', color: 'var(--signal)', padding: '0.06rem 0.3rem', borderRadius: '3px' }}>
              {crossPlatform} on HN too
            </span>
          )}
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 400, color: 'var(--ink-faint)', fontStyle: 'italic' }}>
            hover to expand
          </span>
        </div>
      </div>

      <div className="hf-grid">
        {data.rows.slice(0, 8).map((r, i) => <ModelCard key={r.model_id} row={r} idx={i} />)}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={3} viaCoral={data.meta.via_coral} />
    </div>
  )
}
