'use client'

import { motion } from 'framer-motion'

interface CommunityRepo {
  name: string
  full_name: string
  description: string | null
  html_url: string
  stargazers_count: number
  language: string | null
  pushed_at: string
  owner_avatar: string
  owner_login: string
  topics: string[]
  is_fresh: boolean
}

interface OrgEvent {
  type: string
  actor: string
  actor_avatar: string
  repo: string
  created_at: string
  summary: string
}

interface HNMention {
  title: string
  url: string
  points: number
}

interface CommunityData {
  repos: CommunityRepo[]
  activity: OrgEvent[]
  hn_mentions: HNMention[]
  fresh_count: number
  meta: { sources: string[]; query: string }
}

function timeAgo(iso: string) {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 60) return `${m}m ago`
  if (m < 1440) return `${Math.round(m / 60)}h ago`
  return `${Math.round(m / 1440)}d ago`
}

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05 } } }
const item = { hidden: { opacity: 0, x: -6 }, show: { opacity: 1, x: 0, transition: { duration: 0.2 } } }

export default function CoralCommunitySection({ data }: { data?: CommunityData }) {
  if (!data) return null

  return (
    <div className="col-inner coral-community">
      <div className="section-header" style={{ borderColor: 'var(--teal)', color: 'var(--teal)' }}>
        Coral Community
        <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          {data.fresh_count > 0 && (
            <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.52rem', fontWeight: 700,
              background: 'var(--teal-bg)', color: 'var(--teal)', padding: '0.08rem 0.4rem', borderRadius: '4px' }}>
              {data.fresh_count} new today
            </span>
          )}
        </div>
      </div>

      {/* Recent repos */}
      {data.repos.length > 0 && (
        <div style={{ marginBottom: '0.9rem' }}>
          <div className="cc-label">Recent GitHub activity</div>
          <motion.div className="cc-repo-list" variants={stagger} initial="hidden" animate="show">
            {data.repos.slice(0, 5).map(r => (
              <motion.a key={r.full_name} href={r.html_url} target="_blank" rel="noopener noreferrer"
                variants={item} className="cc-repo-row"
                whileHover={{ x: 3, transition: { duration: 0.1 } }}>
                <img src={r.owner_avatar} alt={r.owner_login} className="cc-avatar" />
                <div className="cc-repo-body">
                  <span className="cc-repo-name">{r.full_name}</span>
                  {r.description && <span className="cc-repo-desc">{r.description.slice(0, 70)}</span>}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.2rem', flexShrink: 0 }}>
                  <span className="cc-time">{timeAgo(r.pushed_at)}</span>
                  {r.is_fresh && (
                    <span className="cc-fresh-pill">🆕 fresh</span>
                  )}
                  {r.stargazers_count > 0 && (
                    <span className="cc-stars">★ {r.stargazers_count}</span>
                  )}
                </div>
              </motion.a>
            ))}
          </motion.div>
        </div>
      )}

      {/* withcoral org activity */}
      {data.activity.length > 0 && (
        <div style={{ marginBottom: '0.75rem' }}>
          <div className="cc-label">withcoral/coral activity</div>
          <div className="cc-activity-list">
            {data.activity.slice(0, 4).map((ev, i) => (
              <div key={i} className="cc-event">
                <img src={ev.actor_avatar} alt={ev.actor} className="cc-avatar cc-avatar-sm" />
                <div className="cc-event-body">
                  <span className="cc-event-actor">{ev.actor}</span>
                  <span className="cc-event-msg">{ev.summary}</span>
                </div>
                <span className="cc-time">{timeAgo(ev.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* HN mentions */}
      {data.hn_mentions.length > 0 && (
        <div>
          <div className="cc-label">HackerNews mentions</div>
          {data.hn_mentions.map((m, i) => (
            <a key={i} href={m.url} target="_blank" rel="noopener noreferrer" className="cc-hn-row">
              <span className="cc-hn-pts">{m.points}</span>
              <span className="cc-hn-title">{m.title}</span>
            </a>
          ))}
        </div>
      )}

      <div style={{ marginTop: '0.6rem', borderTop: '1px solid var(--rule)', paddingTop: '0.5rem' }}>
        <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: '0.55rem', color: 'var(--teal)', fontWeight: 600 }}>
          🪸 {data.meta.query}
        </span>
      </div>
    </div>
  )
}
