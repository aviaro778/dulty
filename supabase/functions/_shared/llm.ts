import { env } from './server.ts'

export interface ChatTurn {
  role: 'system' | 'user' | 'assistant'
  content: string
}

/** One call to OpenRouter that must return JSON. Throws on network errors, returns null on unreadable output. */
export async function askJson(model: string, messages: ChatTurn[], maxTokens: number): Promise<unknown> {
  const base = Deno.env.get('OPENROUTER_BASE_URL') ?? 'https://openrouter.ai/api/v1'
  const res = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${env('OPENROUTER_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ model, messages, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
    signal: AbortSignal.timeout(40_000),
  })
  if (!res.ok) throw new Error(`OpenRouter ${res.status}: ${(await res.text()).slice(0, 300)}`)
  const content = (await res.json())?.choices?.[0]?.message?.content
  if (typeof content !== 'string') return null
  const start = content.indexOf('{')
  const end = content.lastIndexOf('}')
  try {
    return JSON.parse(content.slice(start, end + 1))
  } catch {
    return null
  }
}
