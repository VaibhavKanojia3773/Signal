'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface LifeRow {
  summary: string
  start_time: string
  end_time?: string
  category: string
  location?: string | null
  professor?: string
  notes?: string
  submission_url?: string
  _mock?: boolean
}

interface LifeData {
  rows: LifeRow[]
  is_mock: boolean
  meta: { sources: string[] }
}

const CAT: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  class:      { icon: '📚', label: 'Class',     color: '#1a3060', bg: 'rgba(26,48,96,0.12)' },
  assignment: { icon: '📝', label: 'Due',       color: '#c05000', bg: 'rgba(192,80,0,0.12)' },
  exam:       { icon: '🧪', label: 'Exam',      color: '#c41e1e', bg: 'rgba(196,30,30,0.12)' },
  meeting:    { icon: '🤝', label: 'Meeting',   color: '#1a5c1a', bg: 'rgba(26,92,26,0.12)' },
  birthday:   { icon: '🎂', label: 'Personal',  color: '#8b1a6b', bg: 'rgba(139,26,107,0.12)' },
  notice:     { icon: '📢', label: 'Notice',    color: '#705000', bg: 'rgba(112,80,0,0.12)' },
  event:      { icon: '📅', label: 'Event',     color: '#5a3878', bg: 'rgba(90,56,120,0.12)' },
}

function fmtTime(iso: string) {
  try { return new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }) }
  catch { return '' }
}

function isToday(dateStr: string) {
  const d = new Date(dateStr), n = new Date()
  return d.getDate() === n.getDate() && d.getMonth() === n.getMonth() && d.getFullYear() === n.getFullYear()
}

function isSameDay(a: string, b: Date) {
  const d = new Date(a)
  return d.getDate() === b.getDate() && d.getMonth() === b.getMonth() && d.getFullYear() === b.getFullYear()
}

// ── Day cell in calendar grid ─────────────────────────────────────────────────

function DayCell({ date, events, weekOffset }: { date: Date; events: LifeRow[]; weekOffset: number }) {
  const [open, setOpen] = useState(false)
  const today = isToday(date.toISOString())
  const dayName = date.toLocaleDateString('en-US', { weekday: 'short' })
  const dayNum = date.getDate()
  const monthAbbr = date.toLocaleDateString('en-US', { month: 'short' })
  const isPast = date < new Date(new Date().setHours(0, 0, 0, 0))

  // Sort by time
  const sorted = [...events].sort((a, b) => new Date(a.start_time).getTime() - new Date(b.start_time).getTime())

  return (
    <motion.div
      layout
      className={`cal-day${today ? ' cal-day-today' : ''}${isPast ? ' cal-day-past' : ''}`}
      onHoverStart={() => events.length > 0 && setOpen(true)}
      onHoverEnd={() => setOpen(false)}
      animate={{ boxShadow: open ? 'var(--card-shadow-hover)' : 'var(--card-shadow)' }}
      transition={{ type: 'spring', stiffness: 400, damping: 32 }}
    >
      {/* Day header */}
      <div className="cal-day-header">
        <span className="cal-day-name">{dayName}</span>
        <span className={`cal-day-num${today ? ' cal-day-num-today' : ''}`}>{dayNum}</span>
        {today && <span className="cal-today-dot" />}
      </div>

      {/* Month label for 1st of month */}
      {dayNum === 1 && <span className="cal-month-label">{monthAbbr}</span>}

      {/* Event dots */}
      <div className="cal-dots">
        {sorted.slice(0, 4).map((ev, i) => {
          const cat = CAT[ev.category] ?? CAT.event
          return (
            <span key={i} className="cal-dot" style={{ background: cat.color }} title={ev.summary} />
          )
        })}
        {sorted.length > 4 && (
          <span style={{ fontFamily: "'Space Grotesk', monospace", fontSize: '0.42rem', color: 'var(--ink-faint)' }}>
            +{sorted.length - 4}
          </span>
        )}
      </div>

      {/* Hover expand — show events for this day */}
      <AnimatePresence>
        {open && sorted.length > 0 && (
          <motion.div
            className="cal-day-expand"
            initial={{ opacity: 0, scale: 0.95, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: -4 }}
            transition={{ duration: 0.18, ease: [0.4, 0, 0.2, 1] }}
          >
            <div className="cal-expand-date">
              {date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
            </div>
            {sorted.map((ev, i) => {
              const cat = CAT[ev.category] ?? CAT.event
              return (
                <div key={i} className="cal-expand-event" style={{ borderLeftColor: cat.color, background: cat.bg }}>
                  <div className="cal-expand-event-header">
                    <span>{cat.icon}</span>
                    <span className="cal-expand-event-name">{ev.summary}</span>
                    <span className="cal-expand-tag" style={{ color: cat.color }}>{cat.label}</span>
                  </div>
                  <div className="cal-expand-event-meta">
                    {fmtTime(ev.start_time)}
                    {ev.location && <span> · 📍 {ev.location}</span>}
                  </div>
                  {ev.notes && <div className="cal-expand-notes">{ev.notes.slice(0, 90)}</div>}
                </div>
              )
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function LifeSection({ data }: { data?: LifeData }) {
  const [weekOffset, setWeekOffset] = useState(0)

  // Build the 7-day week starting from Monday
  const today = new Date()
  const startOfWeek = new Date(today)
  const dayOfWeek = today.getDay()
  const daysToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  startOfWeek.setDate(today.getDate() + daysToMonday + weekOffset * 7)
  startOfWeek.setHours(0, 0, 0, 0)

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek)
    d.setDate(startOfWeek.getDate() + i)
    return d
  })

  const weekStart = weekDays[0]
  const weekEnd = weekDays[6]
  const weekLabel = weekStart.getMonth() === weekEnd.getMonth()
    ? `${weekStart.toLocaleDateString('en-US', { month: 'short' })} ${weekStart.getDate()}–${weekEnd.getDate()}`
    : `${weekStart.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} – ${weekEnd.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`

  // Group events by day
  const eventsByDay = weekDays.map(day => ({
    date: day,
    events: (data?.rows ?? []).filter(r => isSameDay(r.start_time, day)),
  }))

  const totalEvents = eventsByDay.reduce((s, d) => s + d.events.length, 0)
  const urgentToday = eventsByDay[dayOfWeek === 0 ? 6 : dayOfWeek - 1]?.events
    .filter(e => e.category === 'exam' || e.category === 'assignment') ?? []

  return (
    <div className="col-inner life-cal-section">
      {/* Section header with week nav */}
      <div className="section-header section-header-coral">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          Your World
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.56rem', fontWeight: 500, color: 'var(--ink-faint)', letterSpacing: '0.04em' }}>
            {weekLabel}
          </span>
          {data?.is_mock && (
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.48rem', color: 'var(--ink-faint)', fontStyle: 'italic' }}>sample</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.25rem' }}>
          <button className="cal-nav-btn" onClick={() => setWeekOffset(o => o - 1)}>‹</button>
          {weekOffset !== 0 && <button className="cal-nav-btn" onClick={() => setWeekOffset(0)}>Today</button>}
          <button className="cal-nav-btn" onClick={() => setWeekOffset(o => o + 1)}>›</button>
        </div>
      </div>

      {/* Urgent today alert */}
      {urgentToday.length > 0 && weekOffset === 0 && (
        <motion.div className="cal-urgent-bar" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.52rem', fontWeight: 700, color: '#c41e1e', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            ⚡ Today
          </span>
          {urgentToday.map((e, i) => {
            const cat = CAT[e.category] ?? CAT.event
            return (
              <span key={i} className="cal-urgent-pill" style={{ color: cat.color, background: cat.bg }}>
                {cat.icon} {e.summary}
              </span>
            )
          })}
        </motion.div>
      )}

      {/* 7-day calendar grid */}
      <div className="cal-week-grid">
        {eventsByDay.map(({ date, events }, i) => (
          <DayCell key={i} date={date} events={events} weekOffset={weekOffset} />
        ))}
      </div>

      {/* Legend */}
      <div className="cal-legend">
        {Object.entries(CAT).slice(0, 6).map(([key, meta]) => (
          <span key={key} className="cal-legend-item">
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: meta.color, display: 'inline-block', flexShrink: 0 }} />
            {meta.label}
          </span>
        ))}
      </div>
    </div>
  )
}
