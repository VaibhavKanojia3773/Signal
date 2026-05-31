import { getTodaysActions, getAllActions } from '@/lib/memory'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const all = searchParams.get('all') === 'true'
  const actions = all ? getAllActions() : getTodaysActions()
  return Response.json({ actions, count: actions.length })
}
