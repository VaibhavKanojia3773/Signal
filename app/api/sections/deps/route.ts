// Dependency Intelligence — npm × GitHub × HN
// Shows your actual stack packages with live health signals
import { coralQuery, injectParams } from '@/coral/client'
import { searchHN } from '@/lib/hn-api'
import { getConfig } from '@/lib/config'

const CORAL_SQL = [
  "SELECT",
  "  p.name AS package, p.version AS latest_version,",
  "  p.weekly_downloads, p.deprecated, p.last_publish,",
  "  COUNT(h.objectID) AS hn_mentions_week,",
  "  MAX(h.points) AS top_hn_score",
  "FROM npm.packages p",
  "LEFT JOIN hackernews.stories h",
  "  ON h.title ILIKE '%' || p.name || '%'",
  "  AND h.created_at > NOW() - INTERVAL '7 days'",
  "WHERE p.name IN (:packages)",
  "GROUP BY p.name, p.version, p.weekly_downloads, p.deprecated, p.last_publish",
  "ORDER BY hn_mentions_week DESC, weekly_downloads DESC",
].join('\n')

interface NpmPackageInfo {
  name: string
  latest_version: string
  weekly_downloads: number
  deprecated: boolean
  description: string
  license: string
  homepage: string | null
  repository: string | null
  last_publish: string
}

async function fetchNpmPackage(name: string): Promise<NpmPackageInfo | null> {
  try {
    const [pkg, downloads] = await Promise.all([
      fetch(`https://registry.npmjs.org/${name}/latest`).then(r => r.ok ? r.json() : null),
      fetch(`https://api.npmjs.org/downloads/point/last-week/${name}`).then(r => r.ok ? r.json() : null),
    ])
    if (!pkg) return null
    return {
      name,
      latest_version: pkg.version ?? '?',
      weekly_downloads: (downloads as { downloads?: number })?.downloads ?? 0,
      deprecated: !!pkg.deprecated,
      description: pkg.description ?? '',
      license: pkg.license ?? '',
      homepage: pkg.homepage ?? null,
      repository: pkg.repository?.url ?? null,
      last_publish: new Date().toISOString(),
    }
  } catch { return null }
}

const DEFAULT_STACK = ['typescript', 'react', 'next', 'fastapi', 'pytorch', 'numpy', 'axios', 'tailwindcss']

export async function GET() {
  const cfg = getConfig()
  // Derive packages from user's tech stack
  const stackPackages = [
    ...cfg.stack.languages.map(l => l.toLowerCase()),
    ...cfg.stack.frameworks.map(f => f === 'nextjs' ? 'next' : f.toLowerCase()),
  ].filter(p => p.length > 1)

  const packages = [...new Set([...stackPackages, ...DEFAULT_STACK])].slice(0, 8)

  // Try Coral first (npm × hackernews JOIN)
  const coralResult = await coralQuery(
    injectParams(CORAL_SQL, { packages: packages.map(p => `'${p}'`).join(', ') }),
    3 * 60 * 60
  )
  if (!coralResult.error && coralResult.rows.length > 0) {
    return Response.json({ rows: coralResult.rows, packages,
      meta: { sources: ['npm', 'hackernews'], query: coralResult.query, via_coral: true } })
  }

  // Direct API fallback
  const rows = await Promise.all(
    packages.map(async (pkg) => {
      const [info, mentions] = await Promise.all([
        fetchNpmPackage(pkg),
        searchHN(pkg, { maxAgeHours: 168, limit: 5 }),
      ])
      if (!info) return null
      return {
        package: pkg,
        latest_version: info.latest_version,
        weekly_downloads: info.weekly_downloads,
        deprecated: info.deprecated,
        description: info.description,
        homepage: info.homepage,
        hn_mentions_week: mentions.length,
        top_hn_score: mentions[0]?.points ?? 0,
        top_hn_story: mentions[0]?.title ?? null,
        top_hn_url: mentions[0]?.url ?? null,
        last_publish: info.last_publish,
        trend: mentions.length > 3 ? 'hot' : mentions.length > 0 ? 'active' : 'quiet',
      }
    })
  )

  const validRows = rows.filter(Boolean).sort((a, b) => (b?.hn_mentions_week ?? 0) - (a?.hn_mentions_week ?? 0))

  return Response.json({ rows: validRows, packages,
    meta: { sources: ['npm', 'hackernews'], query: 'npm registry API + HN Algolia (Coral not connected)', via_coral: false } })
}
