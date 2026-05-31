import { appendAction } from '@/lib/memory'

interface ActionResult {
  error?: string
  [key: string]: unknown
}

// ── GitHub Issues ─────────────────────────────────────────────────────────────

export async function createGitHubIssue({
  owner,
  repo,
  title,
  body,
  labels,
}: {
  owner: string
  repo: string
  title: string
  body?: string
  labels?: string[]
}): Promise<ActionResult> {
  const token = process.env.GITHUB_TOKEN

  if (!token) {
    appendAction({
      type: 'github_issue',
      title,
      details: { owner, repo, body, note: 'logged locally — GITHUB_TOKEN not set' },
      success: false,
      error: 'GITHUB_TOKEN not configured',
    })
    return { error: 'GITHUB_TOKEN not set — action logged locally', logged_locally: true }
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title,
        body:
          body ??
          `*Created automatically by THE DIFF agent.*\n\n${new Date().toISOString()}`,
        labels: labels ?? ['the-diff', 'agent-created'],
      }),
    })

    if (!res.ok) {
      const msg = await res.text()
      return { error: `GitHub ${res.status}: ${msg}` }
    }

    const data = (await res.json()) as { id: number; html_url: string; number: number }
    return { id: data.id, html_url: data.html_url, number: data.number }
  } catch (err) {
    return { error: String(err) }
  }
}

// ── Notion Pages ──────────────────────────────────────────────────────────────

export async function createNotionEntry({
  title,
  content,
  entry_type,
}: {
  title: string
  content?: string
  entry_type: string
}): Promise<ActionResult> {
  const token = process.env.NOTION_TOKEN
  const dbId = process.env.NOTION_DATABASE_ID

  if (!token || !dbId) {
    appendAction({
      type: 'notion_entry',
      title,
      details: { entry_type, content, note: 'logged locally — NOTION_TOKEN or NOTION_DATABASE_ID not set' },
      success: false,
      error: 'Notion credentials not configured',
    })
    return { error: 'NOTION_TOKEN or NOTION_DATABASE_ID not set — action logged locally', logged_locally: true }
  }

  try {
    const res = await fetch('https://api.notion.com/v1/pages', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Notion-Version': '2022-06-28',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        parent: { database_id: dbId },
        properties: {
          title: { title: [{ text: { content: `[THE DIFF] ${title}` } }] },
        },
        children: content
          ? [
              {
                object: 'block',
                type: 'paragraph',
                paragraph: { rich_text: [{ text: { content } }] },
              },
            ]
          : [],
      }),
    })

    if (!res.ok) {
      const msg = await res.text()
      return { error: `Notion ${res.status}: ${msg}` }
    }

    const data = (await res.json()) as { id: string; url: string }
    return { id: data.id, url: data.url }
  } catch (err) {
    return { error: String(err) }
  }
}

// ── Google Calendar ───────────────────────────────────────────────────────────

export async function addCalendarBlock({
  title,
  duration_minutes,
  when,
  notes,
}: {
  title: string
  duration_minutes: number
  when: string
  notes?: string
}): Promise<ActionResult> {
  const startTime = resolveWhen(when)
  const endTime = new Date(startTime.getTime() + duration_minutes * 60_000)
  const token = process.env.GOOGLE_CALENDAR_TOKEN
  const calendarId = process.env.GOOGLE_CALENDAR_ID ?? 'primary'

  if (!token) {
    appendAction({
      type: 'calendar_block',
      title,
      details: {
        duration_minutes,
        when,
        scheduledFor: startTime.toISOString(),
        note: 'logged locally — GOOGLE_CALENDAR_TOKEN not set',
      },
      success: false,
      error: 'Google Calendar token not configured',
    })
    return {
      error: 'GOOGLE_CALENDAR_TOKEN not set — block logged locally',
      logged_locally: true,
      scheduledFor: startTime.toISOString(),
    }
  }

  try {
    const res = await fetch(
      `https://www.googleapis.com/calendar/v3/calendars/${calendarId}/events`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          summary: `[DIFF] ${title}`,
          description:
            notes ?? `Scheduled by THE DIFF agent — ${new Date().toISOString()}`,
          start: { dateTime: startTime.toISOString() },
          end: { dateTime: endTime.toISOString() },
          colorId: '11',
        }),
      }
    )

    if (!res.ok) {
      return { error: `Google Calendar ${res.status}` }
    }

    const data = (await res.json()) as { id: string; htmlLink: string }
    return { id: data.id, htmlLink: data.htmlLink, startTime: startTime.toISOString() }
  } catch (err) {
    return { error: String(err) }
  }
}

function resolveWhen(when: string): Date {
  const d = new Date()
  switch (when) {
    case 'today_morning':
      d.setHours(9, 0, 0, 0)
      return d
    case 'today_afternoon':
      d.setHours(14, 0, 0, 0)
      return d
    case 'tomorrow_morning':
      d.setDate(d.getDate() + 1)
      d.setHours(9, 0, 0, 0)
      return d
    case 'tomorrow_afternoon':
      d.setDate(d.getDate() + 1)
      d.setHours(14, 0, 0, 0)
      return d
    default:
      d.setHours(d.getHours() + 1, 0, 0, 0)
      return d
  }
}
