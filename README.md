# SIGNAL — Developer Intelligence Agent

> **Your developer life, in one live newspaper. Powered by Coral SQL.**

[![Built with Coral](https://img.shields.io/badge/Coral-SQL-00b4c8?style=flat-square)](https://github.com/withcoral/coral)
[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![Groq](https://img.shields.io/badge/Groq-Llama_3.3_70B-orange?style=flat-square)](https://groq.com)
[![WeMakeDevs](https://img.shields.io/badge/WeMakeDevs-Hackathon_2026-purple?style=flat-square)](https://wemakedevs.org)

SIGNAL replaces the 7 tabs you open every morning — GitHub, HackerNews, calendar, Claude Code, npm, arXiv, Stack Overflow — with a single intelligent newspaper that cross-queries all of them using **Coral SQL**.

Every section is a live SQL query. Every headline is a cross-source JOIN that's impossible without Coral.

---

## The Core Insight

Most developer tools show data from one source. SIGNAL uses Coral SQL to JOIN data across completely different systems in a single query:

```sql
-- github.user_repos × hackernews.stories — impossible without Coral
SELECT r.name AS your_repo, s.title AS world_happening, s.points AS signal
FROM github.user_repos r
JOIN hackernews.stories s ON s.title ILIKE '%' || SPLIT_PART(r.name, '-', 1) || '%'
WHERE r.full_name LIKE 'your-username/%'
ORDER BY s.points DESC
```

```sql
-- Real Claude Code session data via coral claude source
SELECT "sessionId", COUNT(*) AS events, MIN(timestamp) AS started
FROM claude.events WHERE "sessionId" IS NOT NULL
GROUP BY "sessionId" ORDER BY started DESC LIMIT 10
```

---

## Features

| Section | Coral Sources | What it shows |
|---|---|---|
| **Breaking News** | hackernews | Live stories filtered by your tech stack |
| **Active Work** | github.commits | Repos + commits with 7-day sparkline |
| **The Mirror** | github.user_repos | SHIPPED / IN_PROGRESS / PLANNED_NOT_BUILT |
| **AI Sessions** | claude.events | Real Claude Code sessions (14,887 events) |
| **Research Radar** | arxiv + github + youtube | Papers with implementations + videos |
| **Skill Gap** | github + stackoverflow + npm | Your languages vs market demand |
| **Life Calendar** | google_calendar | 7-day Google Calendar view, hover to expand |
| **Burnout Index** | github events | Commit pattern analysis, score 0–100 |
| **HuggingFace** | huggingface + hackernews | Trending ML models × HN discussions |
| **Stand-Up** | github + groq | One-click daily standup from real commits |
| **Developer XP** | github + config | Achievements unlocked from real data |
| **Reading Queue** | arxiv + devto + hackernews | Personalized reading list, 3 sources |
| **Coral Community** | github search | Live repos building with Coral right now |
| **Notes** | local | In-app todos/reminders, persisted locally |

### The First Mate Agent

A conversational AI agent that generates Coral SQL dynamically based on your question:

```
You: "Why has my velocity dropped?"

First Mate:
→ Decided to query: github.commits, claude.events
→ SELECT repo_name, COUNT(*) FROM github.commits WHERE committed_at > NOW() - INTERVAL '7 days'...
→ Cross-referenced with claude.events session data
→ Answer: "3 of your last 5 AI sessions produced 0 commits..."
→ Action taken: Created GitHub issue "Review: AI session ROI"
```

The agent uses Groq's tool-use API to decide which Coral queries to run — it writes the SQL itself, not pre-written scripts.

---

## Coral Source Specs (10 specs ready for PR submission)

All specs are in `coral/sources/`. Submit as PRs to [withcoral/coral](https://github.com/withcoral/coral) for $100 each:

| Spec | API | No Auth? |
|---|---|---|
| `hackernews.yaml` | HN Algolia | ✅ Free |
| `arxiv.yaml` | arXiv Export | ✅ Free |
| `npm.yaml` | npm registry | ✅ Free |
| `youtube.yaml` | YouTube Data v3 | API key |
| `stackoverflow.yaml` | Stack Exchange v2.3 | ✅ Free (basic) |
| `reddit.yaml` | Reddit JSON | ✅ Free (public) |
| `pypi.yaml` | PyPI JSON | ✅ Free |
| `huggingface.yaml` | HuggingFace Hub | ✅ Free |
| `devto.yaml` | Dev.to API | ✅ Free |
| `wakatime.yaml` | WakaTime API | API key |

---

## Tech Stack

```
Frontend:    Next.js 16.2 · React 19 · TypeScript · Tailwind CSS 4
Animations:  Framer Motion 12 (3D tilt, layout, SSE streaming)
AI/Agent:    Groq SDK · Llama 3.3 70B · Tool use loop · SSE
Data:        Coral SQL · 3 connected sources · 10 custom specs
Design:      Space Grotesk · Playfair Display · Inter · JetBrains Mono
```

### Architecture

```
SIGNAL (Next.js)
├── 18 Section API Routes  →  Coral SQL first, Direct API fallback
├── First Mate Agent       →  Groq tool-use → coral sql → actions
├── MCP Server             →  Claude Code can call SIGNAL as a tool
└── CORAL SQL LAYER
    ├── claude  (local ~/.claude sessions — no token)
    ├── github  (repos, commits, issues — PAT)
    └── hackernews (custom spec — no auth)
```

---

## Getting Started

### Prerequisites

- Node.js 18+
- [Coral CLI v0.4.1+](https://github.com/withcoral/coral/releases)
- Groq API key (free at [console.groq.com](https://console.groq.com))

### Setup

```bash
git clone https://github.com/YOUR_USERNAME/signal
cd signal
npm install
cp .env.example .env.local
# Edit .env.local with your GROQ_API_KEY and NEXT_PUBLIC_GITHUB_USERNAME
```

### Connect Coral Sources

```bash
# No token needed — reads your local Claude Code transcripts
coral source add claude

# GitHub (requires Personal Access Token with public_repo scope)
coral source add github

# HackerNews (no auth, custom spec)
coral source add --file ./coral/sources/hackernews.yaml
```

### Run

```bash
npm run dev
# Open http://localhost:3000
```

---

## Environment Variables

| Variable | Required | Notes |
|---|---|---|
| `GROQ_API_KEY` | ✅ | Free at console.groq.com |
| `NEXT_PUBLIC_GITHUB_USERNAME` | ✅ | Your GitHub username only |
| `GITHUB_TOKEN` | Recommended | PAT for Coral github source |
| `NOTION_TOKEN` | Optional | Mirror + Corrections sections |
| `GOOGLE_CALENDAR_TOKEN` | Optional | Life Calendar real events |

See `.env.example` for full reference.

---

## Deploy

```bash
npx vercel --prod
# Add env vars in Vercel dashboard
```

---

## MCP Integration

SIGNAL exposes itself as an MCP server — other AI agents can call it:

```bash
claude mcp add --scope user signal -- npx tsx /path/to/signal/mcp/server.ts
# In Claude Code: "Check my signal before I start coding"
```

---

## Built For

**WeMakeDevs "Pirates of the Coral-bean" Hackathon 2026 — Track 2: Personal Agent**

The key insight: Coral's value is the JOIN. `github.commits` meeting `claude.events` in one SQL query creates something genuinely new — developer intelligence that no single-source tool can produce.

---

## License

MIT
