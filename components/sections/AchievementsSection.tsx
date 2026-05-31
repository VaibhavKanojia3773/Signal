'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Badge } from '@/app/api/sections/achievements/route'

interface AchData {
  badges: Badge[]
  earned: number
  total: number
  streak: number
}

function BadgeCard({ badge, idx }: { badge: Badge; idx: number }) {
  const [hovered, setHovered] = useState(false)

  return (
    <motion.div
      layout
      className={`ach-badge${badge.earned ? ' ach-badge-earned' : ' ach-badge-locked'}`}
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={{ opacity: 0, scale: 0.85 }}
      animate={{
        opacity: badge.earned ? 1 : 0.35,
        scale: hovered ? 1.08 : 1,
        y: hovered ? -4 : 0,
        boxShadow: hovered && badge.earned ? `0 8px 24px ${badge.color}30` : 'none',
      }}
      transition={{ type: 'spring', stiffness: 400, damping: 28, delay: idx * 0.04 }}
      title={badge.description}
    >
      <motion.span
        className="ach-icon"
        animate={{ rotate: hovered && badge.earned ? [0, -8, 8, -4, 0] : 0 }}
        transition={{ duration: 0.4 }}
      >
        {badge.icon}
      </motion.span>

      <span className="ach-name" style={{ color: badge.earned ? badge.color : 'var(--ink-faint)' }}>
        {badge.name}
      </span>

      {badge.earned && (
        <span className="ach-check" style={{ color: badge.color }}>✓</span>
      )}

      {/* Tooltip on hover */}
      <AnimatePresence>
        {hovered && (
          <motion.div
            className="ach-tooltip"
            initial={{ opacity: 0, y: 6, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
          >
            <div className="ach-tooltip-title" style={{ color: badge.earned ? badge.color : 'var(--ink-faint)' }}>
              {badge.icon} {badge.name}
            </div>
            <div className="ach-tooltip-desc">{badge.description}</div>
            <div className="ach-tooltip-evidence" style={{ color: badge.earned ? badge.color : 'var(--ink-faint)' }}>
              {badge.evidence}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

export default function AchievementsSection({ data }: { data?: AchData }) {
  if (!data) return null

  return (
    <div className="ach-strip">
      {/* Left: label + score */}
      <div className="ach-label-block">
        <span className="ach-label">Developer XP</span>
        <span className="ach-score">
          <span style={{ color: 'var(--teal)', fontWeight: 700 }}>{data.earned}</span>
          <span style={{ color: 'var(--ink-faint)' }}>/{data.total}</span>
        </span>
        {data.streak >= 3 && (
          <span className="ach-streak">⚡ {data.streak}d</span>
        )}
      </div>

      {/* Badge row */}
      <div className="ach-badges">
        {data.badges.map((b, i) => (
          <BadgeCard key={b.id} badge={b} idx={i} />
        ))}
      </div>
    </div>
  )
}
