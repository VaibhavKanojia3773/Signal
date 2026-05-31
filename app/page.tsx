'use client'

import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { normalizeGitHubUsername } from '@/lib/utils'

import Masthead from '@/components/Masthead'
import BreakingBanner from '@/components/BreakingBanner'
import CoralConsole from '@/components/CoralConsole'
import AgentChat from '@/components/AgentChat'
import ActionsLog from '@/components/ActionsLog'
import NotesWidget from '@/components/NotesWidget'
import AchievementsSection from '@/components/sections/AchievementsSection'

import BreakingSection from '@/components/sections/BreakingSection'
import ActiveWorkSection from '@/components/sections/ActiveWorkSection'
import MirrorSection from '@/components/sections/MirrorSection'
import AISessionsSection from '@/components/sections/AISessionsSection'
import BurnoutSection from '@/components/sections/BurnoutSection'
import DepsSection from '@/components/sections/DepsSection'
import LifeSection from '@/components/sections/LifeSection'
import ResearchSection from '@/components/sections/ResearchSection'
import StackOverflowSection from '@/components/sections/StackOverflowSection'
import HuggingFaceSection from '@/components/sections/HuggingFaceSection'
import DevToSection from '@/components/sections/DevToSection'
import YouTubeSection from '@/components/sections/YouTubeSection'
import CoralCommunitySection from '@/components/sections/CoralCommunitySection'
import StandUpSection from '@/components/sections/StandUpSection'
import SkillGapSection from '@/components/sections/SkillGapSection'
import HeatmapSection from '@/components/sections/HeatmapSection'
import ReadingSection from '@/components/sections/ReadingSection'

const container = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.1 } } }
const fadeUp = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease: [0.4, 0, 0.2, 1] as const } },
}

async function fetchSection(name: string) {
  const res = await fetch(`/api/sections/${name}`)
  if (!res.ok) return null
  return res.json()
}

function Skeleton({ lines = 4, height = 180 }: { lines?: number; height?: number }) {
  return (
    <div style={{ padding: '1.1rem 1.2rem', background: 'var(--surface)', borderRadius: '8px', border: '1px solid var(--rule)', boxShadow: 'var(--card-shadow)', minHeight: `${height}px` }}>
      {Array.from({ length: lines }, (_, i) => (
        <div key={i} className="skeleton" style={{ width: `${55 + (i * 17) % 40}%`, marginBottom: '0.5rem' }} />
      ))}
    </div>
  )
}

function Col({ span, children }: { span: string; children: React.ReactNode }) {
  return <motion.div variants={fadeUp} className={span}>{children}</motion.div>
}

const GITHUB_USERNAME = normalizeGitHubUsername(process.env.NEXT_PUBLIC_GITHUB_USERNAME ?? 'your-username')

const ALL_SECTIONS = [
  'breaking', 'active-work',
  'heatmap',
  'mirror', 'standup', 'notes-placeholder',
  'ai-sessions', 'research',
  'life',
  'skillgap',
  'huggingface', 'stackoverflow',
  'devto', 'youtube',
  'burnout', 'deps', 'reading',
  'coral-community',
  'achievements',
]

// Sections that actually fetch data
const FETCH_SECTIONS = [
  'breaking', 'active-work', 'heatmap', 'mirror', 'standup',
  'ai-sessions', 'research', 'life', 'skillgap',
  'huggingface', 'stackoverflow', 'devto', 'youtube',
  'burnout', 'deps', 'reading', 'coral-community', 'achievements',
]

export default function SignalPage() {
  const [sections, setSections] = useState<Record<string, unknown>>({})
  const [loading, setLoading] = useState<Record<string, boolean>>(
    Object.fromEntries(FETCH_SECTIONS.map(n => [n, true]))
  )

  useEffect(() => {
    FETCH_SECTIONS.forEach(async name => {
      const data = await fetchSection(name)
      setSections(p => ({ ...p, [name]: data }))
      setLoading(p => ({ ...p, [name]: false }))
    })
  }, [])

  const seen = new Set<string>()
  const tickerItems = (
    (sections['breaking'] as { rows?: Array<{ title?: string }> } | undefined)?.rows?.slice(0, 6) ?? []
  ).filter(r => { if (seen.has(r.title ?? '')) return false; seen.add(r.title ?? ''); return true })
   .map(r => ({ title: r.title ?? '', source: 'HN' }))

  const s = (name: string) => sections[name] as never

  return (
    <div className="paper-bg">
      <BreakingBanner items={tickerItems} />
      <Masthead />

      {/* Agent chat */}
      <div className="newspaper-container" style={{ paddingTop: '1.25rem', paddingBottom: 0 }}>
        <AgentChat />
      </div>

      {/* Achievements strip */}
      {!loading['achievements'] && s('achievements') && (
        <div className="newspaper-container" style={{ paddingTop: '0.75rem', paddingBottom: 0 }}>
          <AchievementsSection data={s('achievements')} />
        </div>
      )}

      <motion.main className="newspaper-container" variants={container} initial="hidden" animate="show"
        style={{ paddingTop: '0.75rem' }}>

        {/* ROW 1: Breaking (7) | Active Work (5) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-7">
            {loading['breaking'] ? <Skeleton lines={5} height={380} /> : <BreakingSection data={s('breaking')} />}
          </Col>
          <Col span="col-5">
            {loading['active-work'] ? <Skeleton lines={6} height={380} /> : <ActiveWorkSection data={s('active-work')} />}
          </Col>
        </div>

        {/* ROW 1b: Heatmap — full width */}
        <motion.div variants={fadeUp} style={{ marginBottom: '1rem' }}>
          {loading['heatmap'] ? <Skeleton lines={3} height={130} /> : <HeatmapSection data={s('heatmap')} />}
        </motion.div>

        {/* ROW 2: Mirror (4) | Stand-Up (4) | Notes (4) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-4">
            {loading['mirror'] ? <Skeleton lines={5} /> : <MirrorSection data={s('mirror')} />}
          </Col>
          <Col span="col-4">
            {loading['standup'] ? <Skeleton lines={5} /> : <StandUpSection data={s('standup')} />}
          </Col>
          <Col span="col-4">
            <NotesWidget />
          </Col>
        </div>

        {/* ROW 3: AI Sessions (5) | Research Radar (4) | Burnout (3) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-5">
            {loading['ai-sessions'] ? <Skeleton lines={6} /> : <AISessionsSection data={s('ai-sessions')} />}
          </Col>
          <Col span="col-4">
            {loading['research'] ? <Skeleton lines={5} height={200} /> : <ResearchSection data={s('research')} />}
          </Col>
          <Col span="col-3">
            {loading['burnout'] ? <Skeleton lines={5} /> : <BurnoutSection data={s('burnout')} />}
          </Col>
        </div>

        {/* ROW 4: Life calendar — full width */}
        <motion.div variants={fadeUp} style={{ marginBottom: '1rem' }}>
          {loading['life'] ? <Skeleton lines={4} height={200} /> : <LifeSection data={s('life')} />}
        </motion.div>

        {/* ROW 5: Skill Gap — full width horizontal */}
        <motion.div variants={fadeUp} style={{ marginBottom: '1rem' }}>
          {loading['skillgap'] ? <Skeleton lines={2} height={140} /> : <SkillGapSection data={s('skillgap')} />}
        </motion.div>

        {/* ROW 6: HuggingFace (7) | Stack Overflow Bridge (5) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-7">
            {loading['huggingface'] ? <Skeleton lines={5} height={250} /> : <HuggingFaceSection data={s('huggingface')} />}
          </Col>
          <Col span="col-5">
            {loading['stackoverflow'] ? <Skeleton lines={5} /> : <StackOverflowSection data={s('stackoverflow')} />}
          </Col>
        </div>

        {/* ROW 7: Dev Community (5) | YouTube (7) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-5">
            {loading['devto'] ? <Skeleton lines={5} height={200} /> : <DevToSection data={s('devto')} />}
          </Col>
          <Col span="col-7">
            {loading['youtube'] ? <Skeleton lines={4} height={200} /> : <YouTubeSection data={s('youtube')} />}
          </Col>
        </div>

        {/* ROW 8: Deps (6) | Reading Queue (6) */}
        <div className="newspaper-grid" style={{ marginBottom: '1rem' }}>
          <Col span="col-6">
            {loading['deps'] ? <Skeleton lines={4} /> : <DepsSection data={s('deps')} />}
          </Col>
          <Col span="col-6">
            {loading['reading'] ? <Skeleton lines={5} /> : <ReadingSection data={s('reading')} />}
          </Col>
        </div>

        {/* ROW 9: Coral Community — full width */}
        <motion.div variants={fadeUp} style={{ marginBottom: '1rem' }}>
          {loading['coral-community'] ? <Skeleton lines={5} height={200} /> : <CoralCommunitySection data={s('coral-community')} />}
        </motion.div>

        {/* Actions log */}
        <motion.div variants={fadeUp} style={{ marginBottom: '1rem' }}>
          <ActionsLog />
        </motion.div>

        {/* Footer */}
        <div style={{ borderTop: '1px solid var(--rule)', paddingTop: '1rem', paddingBottom: '4rem', textAlign: 'center' }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.6rem', fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--ink-faint)' }}>
            SIGNAL &nbsp;·&nbsp; <span style={{ color: 'var(--teal)' }}>Coral SQL</span> &nbsp;·&nbsp; 10 source specs · {FETCH_SECTIONS.length} sections
          </span>
        </div>
      </motion.main>

      <CoralConsole />
    </div>
  )
}
