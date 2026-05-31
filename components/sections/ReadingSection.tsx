'use client'

import { motion } from 'framer-motion'

interface ReadItem {
  source: 'arxiv' | 'devto' | 'hn'
  title: string
  url: string
  author?: string
  read_minutes: number
  tags: string[]
  reason: string
}

interface ReadingData {
  items: ReadItem[]
  total_minutes: number
  count: number
  meta: { sources: string[]; query: string }
}

const SOURCE_STYLE: Record<string, { label: string; color: string; bg: string; icon: string }> = {
  arxiv: { label: 'arXiv', color: '#b31b1b', bg: 'rgba(179,27,27,0.1)', icon: '📄' },
  devto: { label: 'Dev.to', color: '#08090a', bg: 'rgba(8,9,10,0.07)', icon: '✍️' },
  hn:    { label: 'HN',    color: '#ff6600', bg: 'rgba(255,102,0,0.1)', icon: '💬' },
}

export default function ReadingSection({ data }: { data?: ReadingData }) {
  if (!data?.items.length) return null

  return (
    <div className="col-inner reading-section">
      <div className="section-header" style={{ borderColor: '#5a3878', color: '#5a3878' }}>
        Today&apos;s Reading Queue
        <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.56rem', fontWeight: 700, color: '#5a3878', background: 'rgba(90,56,120,0.1)', padding: '0.06rem 0.35rem', borderRadius: '3px' }}>
          ~{data.total_minutes}min
        </span>
      </div>

      <div className="reading-list">
        {data.items.map((item, i) => {
          const src = SOURCE_STYLE[item.source] ?? SOURCE_STYLE.hn
          return (
            <motion.a
              key={i}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="reading-item"
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              whileHover={{ x: 4 }}
              transition={{ duration: 0.2, delay: i * 0.06 }}
            >
              <div className="reading-num">{i + 1}</div>
              <div className="reading-body">
                <div className="reading-title">{item.title}</div>
                <div className="reading-meta">
                  <span className="reading-src" style={{ color: src.color, background: src.bg }}>
                    {src.icon} {src.label}
                  </span>
                  <span className="reading-time">{item.read_minutes}m read</span>
                  {item.author && <span className="reading-author">{item.author}</span>}
                </div>
                <div className="reading-reason">{item.reason}</div>
              </div>
              <span className="reading-arrow">→</span>
            </motion.a>
          )
        })}
      </div>

      <div style={{ marginTop: '0.5rem', fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', color: 'var(--ink-faint)', textTransform: 'uppercase', letterSpacing: '0.1em' }}>
        arXiv · Dev.to · HackerNews — personalized for your stack
      </div>
    </div>
  )
}
