'use client'

import { motion } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface SkillRow {
  your_skill: string
  repos_using_it: number
  so_question_count: number
  npm_weekly_downloads: number
  market_signal: string
  trend: 'up' | 'flat' | 'niche'
  so_fmt: string
  npm_fmt: string
}

interface SkillGapData {
  rows: SkillRow[]
  meta: { sources: string[]; query: string; via_coral?: boolean }
}

const TREND_STYLE: Record<string, { color: string; bg: string; arrow: string }> = {
  up:    { color: '#1a5c1a', bg: 'rgba(26,92,26,0.1)',  arrow: '↑' },
  flat:  { color: '#705000', bg: 'rgba(112,80,0,0.1)',  arrow: '→' },
  niche: { color: '#5a3878', bg: 'rgba(90,56,120,0.1)', arrow: '⊙' },
}

const LANG_ICONS: Record<string, string> = {
  TypeScript: '🔷', JavaScript: '💛', Python: '🐍', Rust: '🦀',
  Go: '🐹', Java: '☕', CSS: '🎨', HTML: '🌐', Jupyter: '📓',
  Vue: '💚', Svelte: '🔸', 'C++': '⚙️', C: '⚙️', Shell: '💲',
}

export default function SkillGapSection({ data }: { data?: SkillGapData }) {
  if (!data?.rows.length) return null

  return (
    <div className="col-inner skillgap-section">
      <div className="section-header" style={{ borderColor: '#0d3b8c', color: '#0d3b8c' }}>
        Skill Gap Analysis
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.5rem', fontWeight: 400, color: 'var(--ink-faint)', fontStyle: 'italic' }}>
          your languages × market demand
        </span>
      </div>

      {/* Horizontal skill card row */}
      <div className="skillgap-row">
        {data.rows.map((skill, i) => {
          const t = TREND_STYLE[skill.trend ?? 'flat'] ?? TREND_STYLE.flat
          const icon = LANG_ICONS[skill.your_skill] ?? '💻'
          return (
            <motion.div
              key={skill.your_skill}
              className="skill-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              whileHover={{ y: -4, boxShadow: 'var(--card-shadow-hover)' }}
              transition={{ duration: 0.22, delay: i * 0.05, type: 'spring', stiffness: 300, damping: 25 }}
            >
              <div className="skill-icon">{icon}</div>
              <div className="skill-name">{skill.your_skill}</div>
              <div className="skill-repos">{skill.repos_using_it} repo{skill.repos_using_it !== 1 ? 's' : ''}</div>
              <div className="skill-so">{skill.so_fmt}</div>
              <div className="skill-so-label">SO/mo</div>
              <span className="skill-signal" style={{ color: t.color, background: t.bg }}>
                {t.arrow} {skill.market_signal.split(' ')[0]}
              </span>
            </motion.div>
          )
        })}
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={0} cached={false} ttlHours={24} viaCoral={data.meta.via_coral} />
    </div>
  )
}
