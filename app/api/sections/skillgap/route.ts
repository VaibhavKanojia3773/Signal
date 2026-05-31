// Skill Gap Analysis — github.repositories × stackoverflow.trending_tags × npm.packages
// Shows market demand for the languages you actually use
import { coralQuery, injectParams } from '@/coral/client'
import { getUserRepos } from '@/lib/github-api'
import { getGitHubUsername } from '@/lib/config'

const CORAL_SQL = [
  "SELECT g.language AS your_skill,",
  "  COUNT(DISTINCT g.name) AS repos_using_it,",
  "  COALESCE(s.count, 0) AS so_question_count,",
  "  COALESCE(p.weekly_downloads, 0) AS npm_weekly_downloads,",
  "  CASE",
  "    WHEN s.count > 80000 AND p.weekly_downloads > 5000000 THEN 'HIGH DEMAND'",
  "    WHEN s.count > 30000 THEN 'GROWING'",
  "    WHEN s.count > 0 AND s.count < 10000 THEN 'NICHE'",
  "    ELSE 'STABLE'",
  "  END AS market_signal",
  "FROM github.repositories g",
  "LEFT JOIN stackoverflow.trending_tags s ON LOWER(s.name) = LOWER(g.language)",
  "LEFT JOIN npm.packages p ON LOWER(p.name) = LOWER(g.language)",
  "WHERE g.owner = :username AND g.language IS NOT NULL",
  "GROUP BY g.language, s.count, p.weekly_downloads",
  "ORDER BY repos_using_it DESC, so_question_count DESC",
].join('\n')

interface SOTagInfo {
  name: string
  count: number
}
interface NpmDownload {
  downloads: number
}

async function fetchSOTagCount(tag: string): Promise<number> {
  try {
    const url = `https://api.stackexchange.com/2.3/tags/${encodeURIComponent(tag)}/info?site=stackoverflow`
    const res = await fetch(url)
    if (!res.ok) return 0
    const d = await res.json() as { items: SOTagInfo[] }
    return d.items?.[0]?.count ?? 0
  } catch { return 0 }
}

async function fetchNpmDownloads(pkg: string): Promise<number> {
  try {
    const res = await fetch(`https://api.npmjs.org/downloads/point/last-month/${pkg.toLowerCase()}`)
    if (!res.ok) return 0
    const d = await res.json() as NpmDownload
    return d.downloads ?? 0
  } catch { return 0 }
}

// Map language names to their npm package equivalents for download stats
const LANG_TO_NPM: Record<string, string> = {
  'TypeScript': 'typescript',
  'JavaScript': 'react', // React downloads as proxy for JS ecosystem
  'Python': 'numpy',
  'Rust': 'wasm-pack',
  'Go': 'gopkg',
  'Java': 'java',
  'CSS': 'tailwindcss',
  'HTML': 'vite',
  'Jupyter Notebook': 'jupyter',
  'Vue': 'vue',
  'Svelte': 'svelte',
  'Dart': 'flutter_tools',
  'Kotlin': 'kotlin',
  'Swift': 'swift',
  'C': 'node-gyp',
  'C++': 'node-addon-api',
  'C#': 'dotnet',
  'Ruby': 'rails',
  'PHP': 'laravel',
  'Shell': 'shelljs',
}

// Market demand thresholds based on SO question count
function getMarketSignal(soCount: number, npmDownloads: number): { signal: string; trend: 'up' | 'flat' | 'niche' } {
  if (soCount > 1_000_000 || npmDownloads > 10_000_000) return { signal: 'HIGH DEMAND ↑', trend: 'up' }
  if (soCount > 300_000 || npmDownloads > 1_000_000) return { signal: 'GROWING ↑', trend: 'up' }
  if (soCount > 50_000) return { signal: 'STABLE →', trend: 'flat' }
  if (soCount > 0) return { signal: 'NICHE →', trend: 'niche' }
  return { signal: 'EMERGING', trend: 'flat' }
}

function fmtCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`
  return String(n)
}

export async function GET() {
  const username = getGitHubUsername()

  // Try Coral 3-source JOIN first
  const coralResult = await coralQuery(injectParams(CORAL_SQL, { username }), 24 * 60 * 60)
  if (!coralResult.error && coralResult.rows.length > 0) {
    const rows = coralResult.rows.map(r => ({
      ...r,
      signal: getMarketSignal(r.so_question_count as number, r.npm_weekly_downloads as number),
      so_fmt: fmtCount(r.so_question_count as number),
      npm_fmt: fmtCount(r.npm_weekly_downloads as number),
    }))
    return Response.json({ rows, meta: { sources: ['github', 'stackoverflow', 'npm'], query: coralResult.query, via_coral: true } })
  }

  // Direct API fallback — get all languages from repos, then enrich with SO + npm
  const repos = await getUserRepos(username)
  const langMap: Record<string, number> = {}
  for (const r of repos) {
    if (r.language) langMap[r.language] = (langMap[r.language] ?? 0) + 1
  }

  const languages = Object.entries(langMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)

  const rows = await Promise.all(
    languages.map(async ([lang, count]) => {
      const npmPkg = LANG_TO_NPM[lang] ?? lang.toLowerCase()
      const [soCount, npmDownloads] = await Promise.all([
        fetchSOTagCount(lang.toLowerCase()),
        fetchNpmDownloads(npmPkg),
      ])
      const { signal, trend } = getMarketSignal(soCount, npmDownloads)
      return {
        your_skill: lang,
        repos_using_it: count,
        so_question_count: soCount,
        npm_weekly_downloads: npmDownloads,
        market_signal: signal,
        trend,
        so_fmt: fmtCount(soCount),
        npm_fmt: fmtCount(npmDownloads),
      }
    })
  )

  return Response.json({
    rows: rows.sort((a, b) => b.so_question_count - a.so_question_count),
    meta: { sources: ['github', 'stackoverflow', 'npm'], query: 'GitHub languages + SO tag counts + npm downloads', via_coral: false },
  })
}
