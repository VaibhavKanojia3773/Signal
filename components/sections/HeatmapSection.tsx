'use client'

import { useState, useRef } from 'react'
import { motion } from 'framer-motion'

interface DayData {
  date: string
  count: number
  level: 0 | 1 | 2 | 3 | 4
}

interface HeatmapStats {
  totalContribs: number
  maxDay: number
  activeDays: number
  streak: number
  daysTracked: number
}

interface HeatmapData {
  weeks: DayData[][]
  stats: HeatmapStats
  meta: { sources: string[]; query: string }
}

const LEVEL_COLORS = [
  'rgba(0,0,0,0.06)',
  'rgba(0,180,200,0.22)',
  'rgba(0,180,200,0.48)',
  'rgba(0,180,200,0.78)',
  '#ff4d00',
]

const DAY_LABELS = ['', 'Mon', '', 'Wed', '', 'Fri', '']
const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

export default function HeatmapSection({ data }: { data?: HeatmapData }) {
  const [tooltip, setTooltip] = useState<{ text: string } | null>(null)
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 })
  const wrapRef = useRef<HTMLDivElement>(null)

  if (!data?.weeks.length) return null

  const { stats, weeks } = data

  // Build month labels by finding first week of each month
  const monthLabels: Array<{ month: string; pct: number }> = []
  let lastMonth = -1
  weeks.forEach((week, wi) => {
    const d = new Date(week[0]?.date ?? '')
    if (!isNaN(d.getTime()) && d.getMonth() !== lastMonth) {
      monthLabels.push({ month: MONTH_NAMES[d.getMonth()] ?? '', pct: (wi / weeks.length) * 100 })
      lastMonth = d.getMonth()
    }
  })

  function handleMouseEnter(e: React.MouseEvent, day: DayData) {
    const wrap = wrapRef.current
    if (!wrap) return
    const wrapRect = wrap.getBoundingClientRect()
    const cellRect = e.currentTarget.getBoundingClientRect()
    setTooltipPos({
      top: cellRect.top - wrapRect.top - 36,
      left: cellRect.left - wrapRect.left,
    })
    const dateStr = new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    setTooltip({ text: `${day.count} contribution${day.count !== 1 ? 's' : ''} on ${dateStr}` })
  }

  return (
    <div className="col-inner heatmap-section" ref={wrapRef} style={{ position: 'relative' }}>
      <div className="section-header section-header-navy">
        Contribution Heatmap
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          {stats.streak > 0 && (
            <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.55rem', fontWeight: 700, color: 'var(--signal)' }}>
              ⚡ {stats.streak}d streak
            </span>
          )}
          <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.5rem', color: 'var(--ink-faint)' }}>
            {stats.totalContribs} total
          </span>
        </div>
      </div>

      {/* Month labels — simple flex with percentage positioning */}
      <div style={{ position: 'relative', height: '14px', marginBottom: '4px', paddingLeft: '28px' }}>
        {monthLabels.map(({ month, pct }) => (
          <span key={`${month}-${pct}`} style={{
            position: 'absolute',
            left: `calc(28px + ${pct}%)`,
            fontFamily: "'Space Grotesk', sans-serif",
            fontSize: '0.46rem',
            color: 'var(--ink-faint)',
            whiteSpace: 'nowrap',
          }}>
            {month}
          </span>
        ))}
      </div>

      {/* Grid: day labels + week columns */}
      <div className="heatmap-grid-wrap" onMouseLeave={() => setTooltip(null)}>
        {/* Day-of-week labels */}
        <div className="heatmap-day-labels">
          {DAY_LABELS.map((d, i) => (
            <div key={i} className="heatmap-day-label">{d}</div>
          ))}
        </div>

        {/* Week columns */}
        <div className="heatmap-grid">
          {weeks.map((week, wi) => (
            <div key={wi} className="heatmap-col">
              {week.map((day) => (
                <motion.div
                  key={day.date}
                  className="heatmap-cell"
                  style={{ background: LEVEL_COLORS[day.level] }}
                  initial={{ opacity: 0, scale: 0.4 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.12, delay: (wi * 0.006) + 0.05, ease: 'easeOut' }}
                  onMouseEnter={(e) => handleMouseEnter(e, day)}
                />
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* Tooltip — positioned relative to the section, not viewport */}
      {tooltip && (
        <div className="heatmap-tooltip" style={{
          position: 'absolute',
          top: tooltipPos.top,
          left: tooltipPos.left,
          transform: 'translateX(-50%)',
          pointerEvents: 'none',
          zIndex: 50,
        }}>
          {tooltip.text}
        </div>
      )}

      {/* Legend */}
      <div className="heatmap-legend">
        <span className="heatmap-legend-label">Less</span>
        {LEVEL_COLORS.map((c, i) => (
          <div key={i} className="heatmap-cell heatmap-legend-cell" style={{ background: c }} />
        ))}
        <span className="heatmap-legend-label">More</span>
        <span style={{ marginLeft: 'auto', fontFamily: "'Space Grotesk', monospace", fontSize: '0.5rem', color: 'var(--ink-faint)' }}>
          {stats.activeDays} active · best: {stats.maxDay}/day
        </span>
      </div>
    </div>
  )
}
