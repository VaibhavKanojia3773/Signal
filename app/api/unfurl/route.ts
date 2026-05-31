import { NextRequest } from 'next/server'

export async function GET(req: NextRequest) {
  const url = req.nextUrl.searchParams.get('url')
  if (!url) return Response.json({ error: 'url param required' }, { status: 400 })

  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; TheDiff/1.0; +https://github.com/the-diff)',
      },
      signal: AbortSignal.timeout(4000),
    })
    const html = await res.text()

    const ogImage = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i)?.[1]
      ?? html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i)?.[1]
      ?? html.match(/<meta[^>]+name="twitter:image"[^>]+content="([^"]+)"/i)?.[1]
      ?? null

    const ogTitle = html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i)?.[1]
      ?? html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]
      ?? null

    return Response.json({ image: ogImage, title: ogTitle })
  } catch {
    return Response.json({ image: null, title: null })
  }
}
