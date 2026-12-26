// One door to the image service. IMAGE_API_ENDPOINT decides the dialect:
//   https://fal.run                    -> fal.ai
//   https://api.replicate.com/v1       -> Replicate (official models)
import { env } from './server.ts'

export interface GeneratedImage {
  bytes: Uint8Array
  type: 'image/png' | 'image/jpeg' | 'image/webp'
}

const TIMEOUT_MS = 90_000

export async function createImages(model: string, wording: string, count: number): Promise<GeneratedImage[]> {
  const endpoint = env('IMAGE_API_ENDPOINT').replace(/\/$/, '')
  const signal = AbortSignal.timeout(TIMEOUT_MS)
  const urls = new URL(endpoint).hostname.endsWith('replicate.com')
    ? await replicate(endpoint, model, wording, count, signal)
    : await fal(endpoint, model, wording, count, signal)
  const results = await Promise.allSettled(urls.slice(0, count).map((u) => download(u, signal)))
  for (const r of results) if (r.status === 'rejected') console.error('image download failed', r.reason)
  return results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
}

async function call(url: string, init: RequestInit) {
  const res = await fetch(url, init)
  if (!res.ok) throw new Error(`Image service ${res.status}: ${(await res.text()).slice(0, 300)}`)
  return await res.json()
}

async function fal(endpoint: string, model: string, wording: string, count: number, signal: AbortSignal): Promise<string[]> {
  const out = await call(`${endpoint}/${model}`, {
    method: 'POST',
    signal,
    headers: { Authorization: `Key ${env('IMAGE_API_KEY')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt: wording, num_images: count, enable_safety_checker: true }),
  })
  // When the safety check blanks an image, treat it as not delivered so it is refunded.
  const flagged: boolean[] = out.has_nsfw_concepts ?? []
  return (out.images ?? []).filter((_: unknown, i: number) => !flagged[i]).map((i: { url: string }) => i.url)
}

async function replicate(endpoint: string, model: string, wording: string, count: number, signal: AbortSignal): Promise<string[]> {
  const headers = { Authorization: `Bearer ${env('IMAGE_API_KEY')}`, 'Content-Type': 'application/json' }
  let p = await call(`${endpoint}/models/${model}/predictions`, {
    method: 'POST',
    signal,
    headers: { ...headers, Prefer: 'wait' },
    body: JSON.stringify({ input: { prompt: wording, num_outputs: count } }),
  })
  while (p.status === 'starting' || p.status === 'processing') {
    await new Promise((r) => setTimeout(r, 1500))
    p = await call(`${endpoint}/predictions/${p.id}`, { headers, signal })
  }
  if (p.status !== 'succeeded') throw new Error(`Image service: ${p.status} ${p.error ?? ''}`)
  return [p.output].flat().filter((u: unknown) => typeof u === 'string')
}

async function download(url: string, signal: AbortSignal): Promise<GeneratedImage> {
  const res = await fetch(url, { signal })
  if (!res.ok) throw new Error(`download ${res.status}`)
  const bytes = new Uint8Array(await res.arrayBuffer())
  // Trust the bytes, not the header.
  const type = bytes[0] === 0x89 && bytes[1] === 0x50 ? 'image/png'
    : bytes[0] === 0xff && bytes[1] === 0xd8 ? 'image/jpeg'
    : bytes[0] === 0x52 && bytes[8] === 0x57 ? 'image/webp'
    : null
  if (!type) throw new Error('not an image')
  return { bytes, type }
}
