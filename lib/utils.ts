// Browser-safe utilities — no Node.js imports

export function normalizeGitHubUsername(value: string): string {
  return value
    .replace(/^https?:\/\/(www\.)?github\.com\//i, '')
    .replace(/\/$/, '')
    .trim()
}
