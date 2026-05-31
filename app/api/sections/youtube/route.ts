// YouTube section — uses youtube.yaml Coral source when connected
// Falls back to curated ML/AI recommendations for CSE students
import { coralQuery, injectParams } from '@/coral/client'
import { getTopicsPattern } from '@/lib/config'

const CORAL_SQL = [
  "SELECT video_id, title, channel_title, published_at, view_count, like_count, duration, thumbnail_url",
  "FROM youtube.trending WHERE videoCategoryId = '28'",
  "UNION ALL",
  "SELECT video_id, title, channel_title, published_at, 0, 0, duration, thumbnail_url",
  "FROM youtube.search WHERE q = :query ORDER BY published_at DESC LIMIT 6",
].join('\n')

// Curated ML/AI/CSE videos — real YouTube video IDs for real thumbnails
const ML_PICKS = [
  {
    video_id: 'kCc8FmEb1nY',
    title: "Let's build GPT: from scratch, in code, spelled out",
    channel: 'Andrej Karpathy',
    duration: '1:56:20',
    views: '4.3M',
    tags: ['transformer', 'pytorch', 'nlp'],
    why: 'Directly relevant to your ML assignments',
  },
  {
    video_id: 'iDulhoQ2pro',
    title: 'Attention Is All You Need — Paper Explained',
    channel: 'Yannic Kilcher',
    duration: '1:06:14',
    views: '790K',
    tags: ['attention', 'transformer', 'paper'],
    why: 'For your Attention Mechanism assignment due in 3 days',
  },
  {
    video_id: 'aircAruvnKk',
    title: 'But what is a neural network?',
    channel: '3Blue1Brown',
    duration: '19:13',
    views: '16M',
    tags: ['neural-network', 'backpropagation', 'fundamentals'],
    why: 'Perfect revision before your ML test',
  },
  {
    video_id: 'PeMlggyqz6E',
    title: 'Machine Learning in 100 Seconds',
    channel: 'Fireship',
    duration: '2:41',
    views: '1.2M',
    tags: ['ml', 'overview', 'quick'],
    why: 'Quick refresher for exam prep',
  },
  {
    video_id: 'T2DXrs0OpHU',
    title: 'Stanford CS229 — Machine Learning Full Course',
    channel: 'Stanford Online',
    duration: '20:09:37',
    views: '6.1M',
    tags: ['stanford', 'full-course', 'andrew-ng'],
    why: 'Matches your current ML curriculum',
  },
  {
    video_id: 'GwuHHbvP4qM',
    title: 'But what is a Fourier transform? (+ Diffusion Models)',
    channel: '3Blue1Brown',
    duration: '31:47',
    views: '3.8M',
    tags: ['diffusion', 'math', 'signal-processing'],
    why: 'Background for Deep Learning lab',
  },
]

export async function GET() {
  const topics = getTopicsPattern()
  const query = topics.slice(0, 3).join(' ')

  const coralResult = await coralQuery(injectParams(CORAL_SQL, { query }), 12 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    return Response.json({ rows: coralResult.rows, is_mock: false,
      meta: { sources: ['youtube'], query: coralResult.query, via_coral: true } })
  }

  // Mock: curated picks with real YouTube thumbnails
  const rows = ML_PICKS.map(v => ({
    ...v,
    thumbnail_url: `https://img.youtube.com/vi/${v.video_id}/maxresdefault.jpg`,
    url: `https://www.youtube.com/watch?v=${v.video_id}`,
    is_mock: true,
  }))

  return Response.json({ rows, is_mock: true,
    meta: { sources: ['mock'], note: 'Connect: coral source add --spec ./coral/sources/youtube.yaml' } })
}
