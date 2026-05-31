import fs from 'fs'
import path from 'path'

const NOTES_FILE = path.join(process.cwd(), 'data', 'notes.json')

export interface Note {
  id: string
  text: string
  urgency: 'now' | 'today' | 'soon'
  category: 'work' | 'study' | 'personal' | 'idea'
  done: boolean
  createdAt: string
}

function readNotes(): Note[] {
  try { return JSON.parse(fs.readFileSync(NOTES_FILE, 'utf8')) as Note[] }
  catch { return [] }
}

function writeNotes(notes: Note[]) {
  const dir = path.dirname(NOTES_FILE)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8')
}

export async function GET() {
  return Response.json({ notes: readNotes() })
}

export async function POST(request: Request) {
  const body = await request.json() as { text?: string; urgency?: string; category?: string }
  if (!body.text?.trim()) return Response.json({ error: 'text required' }, { status: 400 })

  const notes = readNotes()
  const note: Note = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    text: body.text.trim(),
    urgency: (body.urgency as Note['urgency']) ?? 'today',
    category: (body.category as Note['category']) ?? 'work',
    done: false,
    createdAt: new Date().toISOString(),
  }
  notes.unshift(note)
  writeNotes(notes.slice(0, 100))
  return Response.json({ note })
}
