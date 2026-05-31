'use client'

import { useState, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import type { AgentEvent, AgentQuery, AgentAction } from '@/lib/agent-types'

// ── Types ─────────────────────────────────────────────────────────────────────

interface ChatMessage {
  id: string
  question: string
  steps: AgentEvent[]
  answer?: string
  queries: AgentQuery[]
  actions: AgentAction[]
  isStreaming: boolean
  error?: string
}

// ── Suggested questions ───────────────────────────────────────────────────────

const SUGGESTIONS = [
  'What should I focus on today?',
  'Where has my velocity dropped?',
  'Any risky dependencies in my stack?',
  'What have I been avoiding longest?',
  'Find something surprising in my data.',
  'How were my AI sessions this week?',
]

// ── Sub-components ────────────────────────────────────────────────────────────

function SourcePill({ source }: { source: string }) {
  return (
    <span className="agent-source-pill">{source}</span>
  )
}

function QueryStep({ event, resultEvent }: {
  event: AgentEvent & { type: 'query' }
  resultEvent?: AgentEvent & { type: 'query_result' }
}) {
  const [open, setOpen] = useState(false)
  const done = !!resultEvent

  return (
    <div className="agent-query-step">
      <div className="agent-query-header" onClick={() => setOpen(o => !o)}>
        <span className="agent-query-status">
          {done
            ? <span className="agent-dot agent-dot-done" />
            : <span className="agent-dot agent-dot-running" />
          }
        </span>
        <span className="agent-query-reasoning">{event.reasoning}</span>
        {done && resultEvent && (
          <span className="agent-query-meta">
            {resultEvent.rowCount} row{resultEvent.rowCount !== 1 ? 's' : ''}
            &nbsp;·&nbsp;{resultEvent.executionMs}ms
          </span>
        )}
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', marginLeft: 'auto' }}>
          {event.sources.map(s => <SourcePill key={s} source={s} />)}
        </div>
        <span className="agent-query-toggle">{open ? '▲' : '▼'}</span>
      </div>
      <AnimatePresence>
        {open && (
          <motion.pre
            className="agent-sql-block"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {event.sql}
          </motion.pre>
        )}
      </AnimatePresence>
    </div>
  )
}

function ActionStep({ event, resultEvent }: {
  event: AgentEvent & { type: 'action' }
  resultEvent?: AgentEvent & { type: 'action_result' }
}) {
  const icons: Record<string, string> = {
    github_issue:   '◆',
    notion_entry:   '◈',
    calendar_block: '◉',
  }

  return (
    <div className={`agent-action-step ${resultEvent?.success === false ? 'agent-action-local' : ''}`}>
      <span className="agent-action-icon">{icons[event.actionType] ?? '◆'}</span>
      <span className="agent-action-title">{event.title}</span>
      {resultEvent && (
        <span className={`agent-action-badge ${resultEvent.success ? 'agent-badge-done' : 'agent-badge-local'}`}>
          {resultEvent.success ? 'done' : 'logged locally'}
        </span>
      )}
    </div>
  )
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  // Pair query events with their result events
  const queryEvents = msg.steps.filter((e): e is AgentEvent & { type: 'query' } => e.type === 'query')
  const resultEvents = msg.steps.filter((e): e is AgentEvent & { type: 'query_result' } => e.type === 'query_result')
  const actionEvents = msg.steps.filter((e): e is AgentEvent & { type: 'action' } => e.type === 'action')
  const actionResults = msg.steps.filter((e): e is AgentEvent & { type: 'action_result' } => e.type === 'action_result')

  return (
    <motion.div
      className="agent-message"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
    >
      {/* Question */}
      <div className="agent-question">{msg.question}</div>

      {/* Thinking / streaming state */}
      {msg.isStreaming && queryEvents.length === 0 && (
        <div className="agent-thinking">
          <span className="agent-thinking-dots">
            <span /><span /><span />
          </span>
          Investigating across your data sources
        </div>
      )}

      {/* Query steps */}
      {queryEvents.length > 0 && (
        <div className="agent-steps">
          {queryEvents.map((qe, i) => (
            <QueryStep key={i} event={qe} resultEvent={resultEvents[i]} />
          ))}
        </div>
      )}

      {/* Action steps */}
      {actionEvents.length > 0 && (
        <div className="agent-actions-taken">
          <div className="agent-section-label">Actions taken</div>
          {actionEvents.map((ae, i) => (
            <ActionStep key={i} event={ae} resultEvent={actionResults[i]} />
          ))}
        </div>
      )}

      {/* Answer */}
      {msg.answer && (
        <div className="agent-answer-block">
          <div className="agent-section-label">First Mate reports</div>
          <p className="agent-answer-text">{msg.answer}</p>
        </div>
      )}

      {/* Error */}
      {msg.error && (
        <div className="agent-error">{msg.error}</div>
      )}

      {/* Streaming indicator */}
      {msg.isStreaming && queryEvents.length > 0 && (
        <div className="agent-thinking" style={{ marginTop: '0.5rem' }}>
          <span className="agent-thinking-dots">
            <span /><span /><span />
          </span>
          Synthesizing findings
        </div>
      )}
    </motion.div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

export default function AgentChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState('')
  const [isAsking, setIsAsking] = useState(false)
  const [open, setOpen] = useState(true)
  const inputRef = useRef<HTMLInputElement>(null)

  const ask = useCallback(async (question: string) => {
    if (!question.trim() || isAsking) return

    const id = `${Date.now()}`
    setMessages(prev => [
      ...prev,
      { id, question, steps: [], queries: [], actions: [], isStreaming: true },
    ])
    setInput('')
    setIsAsking(true)

    try {
      const res = await fetch('/api/agent/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      })

      if (!res.body) throw new Error('No response stream')

      const reader = res.body.getReader()
      const decoder = new TextDecoder()
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buf += decoder.decode(value, { stream: true })
        const parts = buf.split('\n\n')
        buf = parts.pop() ?? ''

        for (const chunk of parts) {
          const line = chunk.trim()
          if (!line.startsWith('data: ')) continue

          const event = JSON.parse(line.slice(6)) as AgentEvent

          setMessages(prev => prev.map(m => {
            if (m.id !== id) return m

            if (event.type === 'answer') {
              return {
                ...m,
                answer: event.content,
                queries: event.queries,
                actions: event.actions,
                isStreaming: false,
              }
            }
            if (event.type === 'done') {
              return { ...m, isStreaming: false }
            }
            if (event.type === 'error') {
              return { ...m, error: event.message, isStreaming: false }
            }
            return { ...m, steps: [...m.steps, event] }
          }))
        }
      }
    } catch (err) {
      setMessages(prev => prev.map(m =>
        m.id === id
          ? { ...m, error: String(err), isStreaming: false }
          : m
      ))
    } finally {
      setIsAsking(false)
    }
  }, [isAsking])

  return (
    <div className="agent-chat-section">
      {/* Header row */}
      <div className="agent-chat-header" onClick={() => setOpen(o => !o)}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span className="agent-header-icon">⚓</span>
          <span className="agent-header-title">FIRST MATE</span>
          <span className="agent-header-sub">Ask anything about your developer life</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="agent-live-dot" />
          <span className="agent-header-toggle">{open ? '▲ collapse' : '▼ expand'}</span>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            style={{ overflow: 'hidden' }}
          >
            {/* Suggestion chips */}
            {messages.length === 0 && (
              <div className="agent-chips">
                {SUGGESTIONS.map(s => (
                  <button
                    key={s}
                    className="agent-chip"
                    onClick={() => ask(s)}
                    disabled={isAsking}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Message history */}
            <div className="agent-messages">
              {messages.map(msg => (
                <MessageBubble key={msg.id} msg={msg} />
              ))}
            </div>

            {/* Input row */}
            <div className="agent-input-row">
              <input
                ref={inputRef}
                className="agent-input"
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') ask(input) }}
                placeholder="Ask your First Mate anything..."
                disabled={isAsking}
                autoComplete="off"
              />
              <button
                className="agent-submit"
                onClick={() => ask(input)}
                disabled={isAsking || !input.trim()}
              >
                {isAsking ? '◌' : 'Ask →'}
              </button>
            </div>

            {messages.length > 0 && (
              <div className="agent-clear-row">
                <button
                  className="agent-clear-btn"
                  onClick={() => setMessages([])}
                >
                  clear history
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
