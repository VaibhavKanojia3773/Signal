import { runMorningAgent, getLastEdition } from '@/lib/morning-agent'

export async function GET() {
  const edition = getLastEdition()
  if (!edition) {
    return Response.json({
      edition: null,
      message: 'No morning edition yet. POST to /api/agent/morning to trigger a run.',
    })
  }
  return Response.json({ edition })
}

export async function POST() {
  try {
    const edition = await runMorningAgent()
    return Response.json({ edition, success: true })
  } catch (err) {
    return Response.json({ error: String(err) }, { status: 500 })
  }
}
