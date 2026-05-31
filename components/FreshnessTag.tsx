interface FreshnessTagProps {
  executionMs?: number
  cached: boolean
  ttlHours?: number
  cachedAt?: string
}

export default function FreshnessTag({
  executionMs,
  cached,
  ttlHours,
  cachedAt,
}: FreshnessTagProps) {
  if (!cached) {
    return (
      <span className="fresh-live">
        Live{executionMs ? ` · ${executionMs}ms` : ''}
      </span>
    )
  }

  if (ttlHours && ttlHours <= 24) {
    return <span className="fresh-today">Today</span>
  }

  const label = cachedAt
    ? `Cached ${cachedAt}`
    : ttlHours
    ? `Refreshes every ${ttlHours}h`
    : 'Cached'

  return <span className="fresh-cached">{label}</span>
}
