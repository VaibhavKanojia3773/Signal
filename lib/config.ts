import fs from 'fs'
import path from 'path'
import yaml from 'js-yaml'
import { normalizeGitHubUsername } from '@/lib/utils'

export { normalizeGitHubUsername }

export interface InterestsConfig {
  profile: {
    github_username: string
    email: string
  }
  stack: {
    languages: string[]
    frameworks: string[]
    topics: string[]
  }
  interests: {
    tech: string[]
    arxiv_categories: string[]
  }
  newspaper: {
    edition_time: string
    timezone: string
  }
}

let _config: InterestsConfig | null = null

export function getConfig(): InterestsConfig {
  if (_config) return _config

  const filePath = path.join(process.cwd(), 'config', 'interests.yaml')
  try {
    const raw = fs.readFileSync(filePath, 'utf8')
    _config = yaml.load(raw) as InterestsConfig
  } catch {
    // Return sensible defaults if file doesn't exist yet
    _config = {
      profile: { github_username: 'your-username', email: 'you@example.com' },
      stack: {
        languages: ['typescript', 'rust', 'python'],
        frameworks: ['nextjs', 'fastapi'],
        topics: ['llms', 'agents', 'distributed-systems'],
      },
      interests: {
        tech: ['ai-agents', 'open-source', 'webassembly'],
        arxiv_categories: ['cs.LG', 'cs.DC'],
      },
      newspaper: { edition_time: '08:00', timezone: 'UTC' },
    }
  }
  return _config
}

export function getGitHubUsername(): string {
  const raw =
    process.env.NEXT_PUBLIC_GITHUB_USERNAME ??
    getConfig().profile.github_username ??
    'your-username'
  return normalizeGitHubUsername(raw)
}

export function getTopicsPattern(): string[] {
  const cfg = getConfig()
  return [
    ...cfg.stack.topics,
    ...cfg.stack.languages,
    ...cfg.interests.tech,
  ]
}
