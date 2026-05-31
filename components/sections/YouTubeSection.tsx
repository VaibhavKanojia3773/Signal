'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import CoralBadge from '@/components/CoralBadge'

interface VideoRow {
  video_id: string
  title: string
  channel: string
  duration: string
  views: string
  tags?: string[]
  why?: string
  thumbnail_url: string
  url: string
}

interface YouTubeData {
  rows: VideoRow[]
  is_mock: boolean
  meta: { sources: string[]; query?: string; via_coral?: boolean }
}

function VideoCard({ video, idx }: { video: VideoRow; idx: number }) {
  const [hovered, setHovered] = useState(false)

  return (
    <motion.div
      layout
      className="yt-card"
      onHoverStart={() => setHovered(true)}
      onHoverEnd={() => setHovered(false)}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: hovered ? -3 : 0, boxShadow: hovered ? '0 18px 42px rgba(42,20,8,0.20)' : '0 2px 6px rgba(42,20,8,0.08)' }}
      transition={{ duration: 0.22, delay: idx * 0.04, ease: [0.4, 0, 0.2, 1] }}
    >
      {/* Thumbnail */}
      <div className="yt-thumb-wrap">
        <motion.img
          src={video.thumbnail_url} alt=""
          className="yt-thumb"
          loading="lazy"
          animate={{ scale: hovered ? 1.05 : 1 }}
          transition={{ duration: 0.4, ease: [0.4, 0, 0.2, 1] }}
          onError={e => { (e.currentTarget as HTMLImageElement).src = `https://picsum.photos/seed/${video.video_id}/480/270` }}
        />
        {/* Play button */}
        <motion.div
          className="yt-play"
          animate={{ opacity: hovered ? 1 : 0.7, scale: hovered ? 1.1 : 1 }}
          transition={{ duration: 0.15 }}
        >
          ▶
        </motion.div>
        <span className="yt-duration">{video.duration}</span>
      </div>

      {/* Card body */}
      <div className="yt-body">
        <a href={video.url} target="_blank" rel="noopener noreferrer" className="yt-title">
          {video.title}
        </a>
        <div className="yt-channel">{video.channel}</div>

        {/* Expanded on hover */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              layout
              key="expand"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              style={{ overflow: 'hidden' }}
            >
              {video.why && (
                <p className="yt-why">{video.why}</p>
              )}
              {video.tags && video.tags.length > 0 && (
                <div className="yt-tags">
                  {video.tags.map(t => (
                    <span key={t} className="yt-tag">#{t}</span>
                  ))}
                </div>
              )}
              <div style={{ marginTop: '0.4rem', display: 'flex', gap: '0.35rem' }}>
                <a href={video.url} target="_blank" rel="noopener noreferrer" className="nc-btn nc-btn-primary" style={{ fontSize: '0.58rem' }}>
                  Watch on YouTube →
                </a>
                <span className="yt-views">{video.views}</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}

export default function YouTubeSection({ data }: { data?: YouTubeData }) {
  if (!data?.rows?.length) return null

  return (
    <div className="col-inner yt-section">
      <div className="section-header" style={{ borderColor: '#ff0000', color: '#cc0000' }}>
        Watch This Week
        <span style={{ fontFamily: "'Libre Franklin', sans-serif", fontSize: '0.52rem', fontWeight: 400, letterSpacing: '0.08em', fontStyle: 'italic', color: 'var(--ink-faint)' }}>
          {data.is_mock ? 'curated for ML/AI/CSE' : 'via YouTube · hover cards'} — hover to expand
        </span>
      </div>

      <div className="yt-grid">
        {data.rows.slice(0, 6).map((v, i) => (
          <VideoCard key={v.video_id ?? i} video={v} idx={i} />
        ))}
      </div>

      {data.meta.sources[0] !== 'mock' && (
        <CoralBadge sources={data.meta.sources} query={data.meta.query ?? ''} executionMs={0} cached={false} ttlHours={12} />
      )}
    </div>
  )
}
