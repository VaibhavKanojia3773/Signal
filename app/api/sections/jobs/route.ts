import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos } from '@/lib/github-api'
import { searchHN } from '@/lib/hn-api'
import { generateEditorial } from '@/lib/groq'
import { getGitHubUsername, getConfig, getTopicsPattern } from '@/lib/config'

// Uses hackernews.hiring_threads — the "Who is Hiring?" posts cross-referenced with your stack
const CORAL_SQL = `
SELECT h.story_text, h.author, h.created_at,
  :keywords AS matched_skills
FROM hackernews.hiring_threads h
WHERE h.created_at > NOW() - INTERVAL '60 days'
  AND (
    h.story_text ILIKE :k1
    OR h.story_text ILIKE :k2
    OR h.story_text ILIKE :k3
    OR h.story_text ILIKE :k4
  )
ORDER BY h.created_at DESC
LIMIT 8`

function parseJobPosting(text: string) {
  if (!text) return { company: 'Unknown', location: 'Unknown', remote: false, salary: null, snippet: text?.slice(0, 180) ?? '' }
  const company = text.match(/\*\*([^|]+)\|/)?.[1]?.trim() ?? text.split('|')[0]?.slice(0, 40).trim() ?? 'Company'
  const remote = /remote/i.test(text)
  const location = text.match(/\|\s*([A-Z][a-z]+(?:,\s*[A-Z]{2})?)\s*\|/)?.[1] ?? (remote ? 'Remote' : 'On-site')
  const salary = text.match(/\$[\d,k]+(?:\s*-\s*\$[\d,k]+)?/)?.[0] ?? null
  const snippet = text.replace(/\n+/g, ' ').slice(0, 200).trim()
  return { company, location, remote, salary, snippet }
}

export async function GET() {
  const username = getGitHubUsername()
  const cfg = getConfig()
  const topics = getTopicsPattern()
  const langs = cfg.stack.languages
  const frameworks = cfg.stack.frameworks
  const allSkills = [...langs, ...frameworks, ...topics].slice(0, 8)

  // ── CORAL first (uses hackernews.hiring_threads from our custom source) ──
  const [k1, k2, k3, k4] = allSkills.map(s => `%${s}%`)
  const coralResult = await coralQuery(
    injectParams(CORAL_SQL, { keywords: allSkills.join(', '), k1: k1 ?? '%typescript%', k2: k2 ?? '%react%', k3: k3 ?? '%python%', k4: k4 ?? '%remote%' }),
    6 * 60 * 60
  )
  if (!coralResult.error && coralResult.rows.length > 0) {
    const rows = coralResult.rows.map(r => ({ ...parseJobPosting(r.story_text as string), matched_skills: allSkills, ts: r.created_at, via_coral: true }))
    const editorial = await generateEditorial('career', rows)
    return Response.json({ rows, editorial, skills: allSkills,
      meta: { sources: ['hackernews'], query: coralResult.query, executionMs: coralResult.executionMs, cached: coralResult.cached, via_coral: true } })
  }

  // ── DIRECT API FALLBACK ─────────────────────────────────────────────
  const rows: Record<string, unknown>[] = []
  for (const skill of allSkills.slice(0, 4)) {
    const stories = await searchHN(`Ask HN: Who is hiring ${skill}`, { maxAgeHours: 60 * 24, limit: 3 })
    for (const s of stories) {
      if (s.story_text) rows.push({ ...parseJobPosting(s.story_text), matched_skill: skill, ts: s.created_at, hn_id: s.objectID })
    }
  }
  const editorial = await generateEditorial('career', rows.slice(0, 5))
  return Response.json({ rows: rows.slice(0, 8), editorial, skills: allSkills,
    meta: { sources: ['hackernews'], query: 'HN Algolia hiring search (connect hackernews source for hiring_threads)', executionMs: 0, cached: false, via_coral: false } })
}
