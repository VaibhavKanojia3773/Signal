'use client'

import { useRef } from 'react'
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
} from 'framer-motion'
import CoralBadge from './CoralBadge'

interface ArticleCardProps {
  badge?: 'breaking' | 'exclusive' | 'analysis'
  imageUrl?: string
  imageCaption?: string
  headline: string
  headlineSize?: 'hero' | 'lg' | 'md' | 'sm'
  byline?: string
  editorial?: string
  dropCap?: boolean
  sources: string[]
  query: string
  executionMs?: number
  cached?: boolean
  ttlHours?: number
  children?: React.ReactNode
  noBorder?: boolean
}

const badgeLabels = {
  breaking:  { label: 'Breaking', cls: 'badge-breaking' },
  exclusive: { label: 'Exclusive', cls: 'badge-exclusive' },
  analysis:  { label: 'Analysis', cls: 'badge-exclusive' },
}

export default function ArticleCard({
  badge,
  imageUrl,
  imageCaption,
  headline,
  headlineSize = 'md',
  byline,
  editorial,
  dropCap = false,
  sources,
  query,
  executionMs,
  cached = false,
  ttlHours,
  children,
  noBorder = false,
}: ArticleCardProps) {
  const cardRef = useRef<HTMLDivElement>(null)

  // Smooth 3D tilt
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const rotateX = useSpring(rawX, { stiffness: 200, damping: 30 })
  const rotateY = useSpring(rawY, { stiffness: 200, damping: 30 })

  // Glare position
  const glareX = useTransform(rotateY, [-8, 8], ['0%', '100%'])
  const glareY = useTransform(rotateX, [8, -8], ['0%', '100%'])

  function onMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = cardRef.current?.getBoundingClientRect()
    if (!rect) return
    const cx = rect.left + rect.width / 2
    const cy = rect.top + rect.height / 2
    rawY.set(((e.clientX - cx) / (rect.width / 2)) * 5)
    rawX.set(-((e.clientY - cy) / (rect.height / 2)) * 5)
  }

  function onMouseLeave() {
    rawX.set(0)
    rawY.set(0)
  }

  const headlineCls =
    headlineSize === 'hero'
      ? 'headline-hero'
      : headlineSize === 'lg'
      ? 'headline-lg'
      : headlineSize === 'sm'
      ? 'headline-sm'
      : 'headline-md'

  return (
    <motion.div
      ref={cardRef}
      className="article-card"
      style={{
        rotateX,
        rotateY,
        transformPerspective: 1200,
        borderRight: noBorder ? 'none' : '1px solid var(--rule-light)',
        padding: '1.25rem 1.5rem',
      }}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      whileHover={{ z: 6 }}
    >
      {/* Glare overlay */}
      <motion.div
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: useTransform(
            [glareX, glareY],
            ([x, y]) =>
              `radial-gradient(circle at ${x} ${y}, rgba(255,252,220,0.12) 0%, transparent 60%)`
          ),
          opacity: 0,
          transition: 'opacity 0.25s',
        }}
        whileHover={{ opacity: 1 }}
      />

      {/* Badge */}
      {badge && (
        <div>
          <span className={badgeLabels[badge].cls}>
            {badgeLabels[badge].label}
          </span>
        </div>
      )}

      {/* OG image */}
      {imageUrl && (
        <div>
          <motion.img
            src={imageUrl}
            alt={headline}
            className="article-image"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4 }}
            onError={(e) => {
              ;(e.currentTarget as HTMLImageElement).style.display = 'none'
            }}
          />
          {imageCaption && <p className="photo-caption">{imageCaption}</p>}
        </div>
      )}

      {/* Headline */}
      <h2 className={headlineCls}>{headline}</h2>

      {/* Byline */}
      {byline && <p className="byline">{byline}</p>}

      {/* Editorial copy */}
      {editorial && (
        <div className={`body-text ${dropCap ? 'drop-cap' : ''}`}>
          <p>{editorial}</p>
        </div>
      )}

      {/* Slot for section-specific content */}
      {children}

      {/* Coral badge always at bottom */}
      <CoralBadge
        sources={sources}
        query={query}
        executionMs={executionMs}
        cached={cached}
        ttlHours={ttlHours}
      />
    </motion.div>
  )
}
