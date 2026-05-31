'use client'

import { useState, useEffect } from 'react'

export default function Masthead() {
  const [clock, setClock] = useState({ date: '', time: '' })

  useEffect(() => {
    const update = () => {
      const now = new Date()
      setClock({
        date: now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }),
        time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }),
      })
    }
    update()
    const t = setInterval(update, 30_000)
    return () => clearInterval(t)
  }, [])

  return (
    <header style={{
      background: 'var(--masthead-bg)',
      marginLeft: 'calc(-50vw + 50%)',
      marginRight: 'calc(-50vw + 50%)',
      paddingLeft: 'calc(50vw - 50% + 1.25rem)',
      paddingRight: 'calc(50vw - 50% + 1.25rem)',
      paddingTop: '1.5rem',
      paddingBottom: '1.4rem',
      position: 'relative',
    }}>
      {/* Top accent bar */}
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, var(--signal) 0%, var(--teal) 100%)' }} />

      <div style={{ maxWidth: '1380px', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h1 className="masthead-title" style={{ marginBottom: '0.15rem' }}>SIGNAL</h1>
          <p style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.62rem', fontWeight: 500, letterSpacing: '0.06em', color: 'rgba(255,255,255,0.45)', margin: 0 }}>
            Your developer intelligence, daily &nbsp;·&nbsp;{' '}
            <span style={{ color: 'var(--teal)' }}>Coral SQL</span>
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.3rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--live-green)', display: 'inline-block', boxShadow: '0 0 8px var(--live-green)', animation: 'pulse-live 2s ease-in-out infinite' }} />
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.58rem', fontWeight: 600, color: 'var(--live-green)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>Live</span>
          </div>
          {/* suppressHydrationWarning: clock is intentionally client-only */}
          <span suppressHydrationWarning style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.6rem', color: 'rgba(255,255,255,0.4)', letterSpacing: '0.05em' }}>
            {clock.date}{clock.date && clock.time ? ` · ${clock.time}` : ''}
          </span>
        </div>
      </div>

      <div style={{ position: 'absolute', bottom: '-16px', left: 0, right: 0, height: '16px', background: 'linear-gradient(to bottom, rgba(12,12,14,0.2), transparent)', pointerEvents: 'none' }} />
    </header>
  )
}
