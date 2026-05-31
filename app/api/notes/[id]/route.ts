import fs from 'fs'
import path from 'path'
import type { Note } from '../route'

const NOTES_FILE = path.join(process.cwd(), 'data', 'notes.json')

function readNotes(): Note[] {
  try { return JSON.parse(fs.readFileSync(NOTES_FILE, 'utf8')) as Note[] }
  catch { return [] }
}
function writeNotes(notes: Note[]) {
  fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), 'utf8')
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await request.json() as Partial<Note>
  const notes = readNotes()
  const idx = notes.findIndex(n => n.id === id)
  if (idx === -1) return Response.json({ error: 'not found' }, { status: 404 })
  notes[idx] = { ...notes[idx], ...body }
  writeNotes(notes)
  return Response.json({ note: notes[idx] })
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const notes = readNotes().filter(n => n.id !== id)
  writeNotes(notes)
  return Response.json({ ok: true })
}
