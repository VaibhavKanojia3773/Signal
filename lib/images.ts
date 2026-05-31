// Dynamic image utilities for newspaper article photos

// GitHub repo OG image — always works, no auth required
export function githubOgImage(owner: string, repo: string): string {
  return `https://opengraph.githubassets.com/1/${owner}/${repo}`
}

// GitHub user avatar
export function githubAvatar(username: string, size = 80): string {
  return `https://github.com/${username}.png?size=${size}`
}

// Deterministic Picsum photo based on any string seed
// Returns a consistent image for the same topic every time
export function seededPhoto(seed: string, width = 800, height = 300): string {
  // Hash seed to a number
  let hash = 0
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0
  }
  const id = (hash % 1000) + 1
  return `https://picsum.photos/seed/${id}/${width}/${height}`
}

// arXiv papers don't have images, generate a gradient-based visual
// Returns an SVG data URL with colors derived from paper ID
export function arxivVisual(arxivId: string): string {
  let h1 = 0, h2 = 0
  for (let i = 0; i < arxivId.length; i++) {
    h1 = (h1 * 31 + arxivId.charCodeAt(i)) >>> 0
    h2 = (h2 * 37 + arxivId.charCodeAt(i)) >>> 0
  }
  const hue1 = h1 % 360
  const hue2 = (h2 % 360 + 180) % 360
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="300">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" style="stop-color:hsl(${hue1},35%,75%);stop-opacity:1"/>
        <stop offset="100%" style="stop-color:hsl(${hue2},35%,65%);stop-opacity:1"/>
      </linearGradient>
    </defs>
    <rect width="800" height="300" fill="url(#g)" opacity="0.7"/>
    <rect width="800" height="300" fill="url(%23n)" opacity="0.08"/>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

// Attempt to fetch OG image from a URL — used for HN story images
// This runs server-side via the /api/unfurl route
export async function fetchOgImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(
      `/api/unfurl?url=${encodeURIComponent(url)}`,
      { signal: AbortSignal.timeout(4000) }
    )
    if (!res.ok) return null
    const json = await res.json()
    return (json.image as string) ?? null
  } catch {
    return null
  }
}

// Extract GitHub owner/repo from a URL
export function extractGithubRepo(url: string): { owner: string; repo: string } | null {
  const m = url.match(/github\.com\/([^/]+)\/([^/\s?#]+)/)
  if (!m) return null
  return { owner: m[1], repo: m[2] }
}
