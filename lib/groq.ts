import Groq from 'groq-sdk'

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })

// Section voice map — each section has a distinct editorial voice
const VOICES: Record<string, string> = {
  breaking:     'Wire service correspondent. Urgent, factual, present tense. 2 sentences max.',
  mirror:       'Honest op-ed columnist. Slightly uncomfortable. Never softens bad data. 3 sentences.',
  corrections:  'Formal newspaper correction. Deadpan. "CORRECTION: On [date] we reported..." format. 2 sentences.',
  briefing:     'Military morning briefing. Dense, structured, no fluff. Bullet-point tone in prose. 3 sentences.',
  ai_sessions:  'Dry technology columnist. Wry observation about AI assistance vs. human output. 2 sentences.',
  graveyard:    'Obituary writer. Respectful but honest about abandonment. 2 sentences.',
  weather:      'Weather forecaster. Map ecosystem health to weather conditions. 1-2 sentences.',
  serendipity:  'Discovery journalist. Excited about unexpected connections. 3 sentences.',
  challenge:    'Mission briefing officer. Direct, motivating, slightly stern. 2 sentences.',
  word_of_day:  'Lexicographer. Formal dictionary entry with real-world usage in developer context. 2-3 sentences.',
  career:       'Career advisor. Specific, data-driven, no platitudes. 2 sentences.',
}

const SYSTEM = `You are the editorial AI for THE DIFF — a personalized developer newspaper powered by Coral SQL.
Your job is to transform structured data from Coral queries into concise, newspaper-quality editorial copy.
Rules:
- Match the voice for each section exactly as instructed
- Be honest, even uncomfortable. Never say "it seems" or "perhaps"
- Never reference "the data", "the query", "the SQL", or "the system"
- Never use em dashes excessively
- If data is empty, write 1 sentence: "Nothing to report today."
- Write as if the facts are simply true and the reader already knows the context`

export async function generateEditorial(
  section: string,
  data: Record<string, unknown>[]
): Promise<string> {
  if (!process.env.GROQ_API_KEY) {
    return getFallback(section, data)
  }

  try {
    const voice = VOICES[section] ?? 'Newspaper reporter. Factual, concise. 2 sentences.'
    const res = await groq.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      max_tokens: 180,
      temperature: 0.72,
      messages: [
        { role: 'system', content: SYSTEM },
        {
          role: 'user',
          content: `Section: ${section}\nVoice: ${voice}\n\nData:\n${JSON.stringify(data, null, 2)}\n\nWrite the editorial copy now.`,
        },
      ],
    })
    return res.choices[0]?.message?.content?.trim() ?? getFallback(section, data)
  } catch {
    return getFallback(section, data)
  }
}

// Fallback copy when Groq is unavailable or quota exceeded
function getFallback(section: string, data: Record<string, unknown>[]): string {
  if (!data.length) return 'Nothing to report today.'
  const fallbacks: Record<string, string> = {
    breaking:    'The ecosystem is moving. New signals detected across your stack.',
    mirror:      'The gap between what you consume and what you build continues to grow.',
    corrections: 'CORRECTION: Previous intentions have not been matched by commit history.',
    briefing:    'Context loaded. Three priorities remain unresolved from yesterday.',
    ai_sessions: 'Several AI sessions produced no corresponding commits. The conversation continues.',
    graveyard:   'An abandoned project stirs. The market has caught up.',
    weather:     'Conditions across your stack vary. Proceed with awareness.',
    serendipity: 'An unexpected connection surfaced today across three data sources.',
    challenge:   'Your oldest open issue awaits. Today is a good day to close it.',
    career:      'Your demonstrated skills align with current market demand in key areas.',
  }
  return fallbacks[section] ?? 'Data retrieved. Analysis complete.'
}
