// Optional nightly job. New text models arrive as 'candidate'; only an admin approves them.
import { adminClient, env, json, must } from '../_shared/server.ts'

// A typical chat call, used to turn per-token prices into one comparable number.
const INPUT_TOKENS = 3000
const OUTPUT_TOKENS = 300

Deno.serve(async (req) => {
  try {
    if (req.headers.get('x-sync-secret') !== env('SYNC_SECRET')) return json({ error: 'unauthorized' }, 401)
    const endpoint = Deno.env.get('OPENROUTER_MODELS_ENDPOINT') ?? 'https://openrouter.ai/api/v1/models'
    const res = await fetch(endpoint, { signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`models endpoint ${res.status}`)
    const listed = (await res.json()).data as { id: string; name?: string; pricing?: { prompt?: string; completion?: string } }[]

    const db = adminClient()
    const known = new Map<string, number | null>()
    for (let from = 0; ; from += 1000) {
      const page = must(await db.from('models').select('id, cost_per_call').eq('gateway', 'openrouter').order('id').range(from, from + 999))
      for (const m of page) known.set(m.id, m.cost_per_call)
      if (page.length < 1000) break
    }

    const now = new Date().toISOString()
    const added = []
    const changed = []
    for (const m of listed) {
      const cost = Number(m.pricing?.prompt) * INPUT_TOKENS + Number(m.pricing?.completion) * OUTPUT_TOKENS
      // Routers such as openrouter/auto report -1: the price is not fixed.
      const cost_per_call = Number.isFinite(cost) && cost >= 0 ? Number(cost.toFixed(6)) : null
      if (!known.has(m.id)) {
        added.push({ id: m.id, gateway: 'openrouter', category: 'text', display_name: m.name ?? m.id, cost_per_call, synced_at: now })
      } else if (known.get(m.id) !== cost_per_call) {
        changed.push({ id: m.id, cost_per_call })
      }
    }
    if (added.length) {
      const { error } = await db.from('models').upsert(added, { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw error
    }
    for (const c of changed) {
      const { error } = await db.from('models').update({ cost_per_call: c.cost_per_call, needs_review: true, synced_at: now }).eq('id', c.id)
      if (error) throw error
    }
    return json({ added: added.length, changed: changed.length })
  } catch (e) {
    console.error(e)
    return json({ error: 'server_error' }, 500)
  }
})
