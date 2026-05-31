'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { Note } from '@/app/api/notes/route'

const URGENCY: Record<string, { label: string; color: string; bg: string }> = {
  now:   { label: 'Now',   color: '#e63946', bg: 'rgba(230,57,70,0.1)' },
  today: { label: 'Today', color: '#d4900a', bg: 'rgba(212,144,10,0.1)' },
  soon:  { label: 'Soon',  color: '#5a5a60', bg: 'rgba(90,90,96,0.08)' },
}

const CATEGORY: Record<string, { icon: string }> = {
  work:    { icon: '💼' },
  study:   { icon: '📚' },
  personal:{ icon: '🌱' },
  idea:    { icon: '💡' },
}

export default function NotesWidget() {
  const [notes, setNotes] = useState<Note[]>([])
  const [text, setText] = useState('')
  const [urgency, setUrgency] = useState<Note['urgency']>('today')
  const [category, setCategory] = useState<Note['category']>('work')
  const [adding, setAdding] = useState(false)
  const [open, setOpen] = useState(true)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    fetch('/api/notes').then(r => r.json()).then(d => setNotes(d.notes ?? []))
  }, [])

  async function addNote() {
    if (!text.trim()) return
    const res = await fetch('/api/notes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: text.trim(), urgency, category }),
    })
    const d = await res.json() as { note: Note }
    setNotes(prev => [d.note, ...prev])
    setText('')
    setAdding(false)
  }

  async function toggleDone(id: string, done: boolean) {
    await fetch(`/api/notes/${id}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ done }),
    })
    setNotes(prev => prev.map(n => n.id === id ? { ...n, done } : n))
  }

  async function deleteNote(id: string) {
    await fetch(`/api/notes/${id}`, { method: 'DELETE' })
    setNotes(prev => prev.filter(n => n.id !== id))
  }

  const pending = notes.filter(n => !n.done)
  const done = notes.filter(n => n.done)

  return (
    <div className="notes-widget">
      <div className="notes-header" onClick={() => setOpen(o => !o)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.85rem' }}>📌</span>
          <span className="notes-title">Quick Notes</span>
          {pending.length > 0 && (
            <span className="notes-badge">{pending.length}</span>
          )}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <button className="notes-add-btn" onClick={e => { e.stopPropagation(); setAdding(a => !a); setOpen(true); setTimeout(() => inputRef.current?.focus(), 50) }}>
            {adding ? '×' : '+ Add'}
          </button>
          <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.55rem', color: 'var(--ink-faint)' }}>
            {open ? '▲' : '▼'}
          </span>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }} style={{ overflow: 'hidden' }}>

            {/* Add form */}
            <AnimatePresence>
              {adding && (
                <motion.div className="notes-add-form" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}>
                  <textarea ref={inputRef} className="notes-input" value={text}
                    onChange={e => setText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); addNote() } }}
                    placeholder="Type a note, reminder, or idea... (Enter to save)"
                    rows={2} />
                  <div className="notes-form-controls">
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {(Object.keys(URGENCY) as Note['urgency'][]).map(u => (
                        <button key={u} className="notes-pill"
                          style={urgency === u ? { background: URGENCY[u].bg, color: URGENCY[u].color, borderColor: URGENCY[u].color } : {}}
                          onClick={() => setUrgency(u)}>
                          {URGENCY[u].label}
                        </button>
                      ))}
                    </div>
                    <div style={{ display: 'flex', gap: '0.3rem' }}>
                      {(Object.keys(CATEGORY) as Note['category'][]).map(c => (
                        <button key={c} className="notes-pill"
                          style={category === c ? { background: 'var(--teal-bg)', color: 'var(--teal)', borderColor: 'var(--teal)' } : {}}
                          onClick={() => setCategory(c)}>
                          {CATEGORY[c].icon} {c}
                        </button>
                      ))}
                    </div>
                    <button className="notes-save-btn" onClick={addNote} disabled={!text.trim()}>Save →</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Notes list */}
            <div className="notes-list">
              <AnimatePresence>
                {pending.map(n => (
                  <motion.div key={n.id} className="note-item"
                    layout initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 6, height: 0 }} transition={{ duration: 0.18 }}>
                    <button className="note-check" onClick={() => toggleDone(n.id, true)} />
                    <div className="note-body">
                      <span className="note-text">{n.text}</span>
                      <div className="note-meta">
                        <span className="note-cat">{CATEGORY[n.category]?.icon}</span>
                        <span className="note-urgency" style={{ color: URGENCY[n.urgency]?.color, background: URGENCY[n.urgency]?.bg }}>
                          {URGENCY[n.urgency]?.label}
                        </span>
                      </div>
                    </div>
                    <button className="note-delete" onClick={() => deleteNote(n.id)}>×</button>
                  </motion.div>
                ))}
              </AnimatePresence>

              {done.length > 0 && (
                <div className="notes-done-section">
                  <span className="notes-done-label">{done.length} done</span>
                  {done.slice(0, 3).map(n => (
                    <motion.div key={n.id} className="note-item note-done" layout
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                      <button className="note-check note-check-done" onClick={() => toggleDone(n.id, false)}>✓</button>
                      <span className="note-text" style={{ textDecoration: 'line-through', opacity: 0.45 }}>{n.text}</span>
                      <button className="note-delete" onClick={() => deleteNote(n.id)}>×</button>
                    </motion.div>
                  ))}
                </div>
              )}

              {notes.length === 0 && !adding && (
                <p className="notes-empty">No notes yet. Add a reminder, idea, or todo above.</p>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
