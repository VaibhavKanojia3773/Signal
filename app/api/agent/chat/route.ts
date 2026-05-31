import { runAgentLoop } from '@/lib/agent'
import { appendInteraction, appendAction } from '@/lib/memory'
import type { AgentEvent } from '@/lib/agent-types'

export async function POST(request: Request) {
  const body = await request.json() as { question?: string }
  const question = body.question?.trim()

  if (!question) {
    return Response.json({ error: 'question required' }, { status: 400 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (event: AgentEvent) => {
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`))
      }

      try {
        const result = await runAgentLoop(question, send)

        // Persist to memory
        appendInteraction({
          timestamp: new Date().toISOString(),
          question,
          answer: result.answer,
          queries: result.queries,
          actions: result.actions,
        })

        for (const action of result.actions) {
          appendAction(action)
        }
      } catch (err) {
        send({ type: 'error', message: String(err) })
      } finally {
        controller.enqueue(encoder.encode('data: {"type":"done"}\n\n'))
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    },
  })
}
