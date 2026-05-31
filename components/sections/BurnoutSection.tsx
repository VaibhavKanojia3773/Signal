'use client'

import { motion } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface BurnoutAnalysis {
  score: number
  label: 'HIGH' | 'MODERATE' | 'LOW' | 'UNKNOWN'
  peakHour: string | null
  weekendCommits: number
  lateNightCommits: number
  streakDays: number
  longestGap: number
  recommendation: string
  activeDays?: number
}

interface BurnoutData {
  analysis: BurnoutAnalysis
  editorial: string
  meta: { sources: string[]; query: string; executionMs: number; cached: boolean; via_coral?: boolean }
}

const LABEL_STYLE: Record<string, { color: string; bg: string }> = {
  HIGH:     { color: '#c41e1e', bg: 'rgba(196,30,30,0.12)' },
  MODERATE: { color: '#e05c2a', bg: 'rgba(224,92,42,0.12)' },
  LOW:      { color: '#1a5c1a', bg: 'rgba(26,92,26,0.12)' },
  UNKNOWN:  { color: 'var(--ink-faint)', bg: 'rgba(42,26,8,0.06)' },
}

function ScoreBar({ score, label }: { score: number; label: string }) {
  const style = LABEL_STYLE[label] ?? LABEL_STYLE.UNKNOWN
  return (
    <div style={{ margin: '0.65rem 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.3rem' }}>
        <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: '0.52rem', fontWeight: 700, letterSpacing: '0.15em', textTransform: 'uppercase', color: 'var(--ink-faint)' }}>
          Burnout Risk
        </span>
        <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '1.4rem', fontWeight: 900, color: style.color, lineHeight: 1 }}>
          {score}<span style={{ fontSize: '0.65rem', fontWeight: 400 }}>/100</span>
        </span>
      </div>
      <div style={{ height: '6px', background: 'var(--rule-light)', borderRadius: '3px', overflow: 'hidden' }}>
        <motion.div
          style={{ height: '100%', borderRadius: '3px', background: `linear-gradient(90deg, var(--live-green), ${style.color})` }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
        />
      </div>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.2rem' }}>
        <span className="life-tag" style={{ color: style.color, background: style.bg }}>
          {label === 'HIGH' ? '⚡ HIGH RISK' : label === 'MODERATE' ? '⚠ MODERATE' : label === 'LOW' ? '✓ HEALTHY' : '— UNKNOWN'}
        </span>
      </div>
    </div>
  )
}

function Stat({ label, value, alert = false }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div style={{ padding: '0.3rem 0', borderBottom: '1px solid var(--rule-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
      <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: '0.62rem', color: 'var(--ink-faint)' }}>{label}</span>
      <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '0.65rem', fontWeight: 700,
        color: alert ? '#c41e1e' : 'var(--ink-2)' }}>{value}</span>
    </div>
  )
}

export default function BurnoutSection({ data }: { data?: BurnoutData }) {
  if (!data) return null
  const { analysis } = data

  return (
    <div className="col-inner" style={{ borderLeft: '4px solid var(--section-red)', paddingLeft: 'calc(1.5rem - 4px)' }}>
      <div className="section-header" style={{ borderColor: 'var(--section-red)', color: 'var(--section-red)' }}>
        Burnout Index
        <span style={{ fontWeight: 400, fontSize: '0.52rem', color: 'var(--ink-faint)', letterSpacing: '0.08em', fontStyle: 'italic' }}>
          30-day pattern
        </span>
      </div>

      <ScoreBar score={analysis.score} label={analysis.label} />

      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {analysis.peakHour && <Stat label="Peak coding hour" value={analysis.peakHour} alert={analysis.score >= 60} />}
        <Stat label="Weekend commits" value={analysis.weekendCommits} alert={analysis.weekendCommits > 10} />
        <Stat label="Late-night commits" value={analysis.lateNightCommits} alert={analysis.lateNightCommits > 5} />
        <Stat label="Active days / 30" value={analysis.activeDays ?? analysis.streakDays} />
        <Stat label="Longest gap (days)" value={analysis.longestGap} />
      </div>

      <div style={{ marginTop: '0.7rem', padding: '0.5rem 0.6rem', background: 'rgba(42,26,8,0.04)', borderLeft: '3px solid var(--ink-light)', borderRadius: '0 2px 2px 0' }}>
        <div style={{ fontFamily: "'Source Serif 4', serif", fontSize: '0.78rem', lineHeight: 1.55, color: 'var(--ink-2)', fontStyle: 'italic' }}>
          {analysis.recommendation}
        </div>
      </div>

      <CoralBadge sources={data.meta.sources} query={data.meta.query} executionMs={data.meta.executionMs} cached={data.meta.cached} ttlHours={6} />
    </div>
  )
}
