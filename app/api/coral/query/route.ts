import { coralQuery } from '@/coral/client'
import { NextRequest } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { sql } = await req.json()
    if (!sql || typeof sql !== 'string') {
      return Response.json({ error: 'sql required' }, { status: 400 })
    }
    const result = await coralQuery(sql, 0) // no cache for console queries
    return Response.json(result)
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 500 })
  }
}
