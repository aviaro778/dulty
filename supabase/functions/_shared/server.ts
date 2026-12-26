import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'

export const cors = {
  'Access-Control-Allow-Origin': '*', // auth is a bearer token, never a cookie
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } })

export class HttpError extends Error {
  constructor(public status: number, public code: string) {
    super(code)
  }
}

export function env(name: string): string {
  const value = Deno.env.get(name)
  if (!value || value.startsWith('<')) throw new Error(`Missing secret: ${name}`)
  return value
}

export const adminClient = (): SupabaseClient =>
  createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } })

/** Serves POST requests from a signed-in user. Error details go to the log, never to the client. */
export function serveUser(handler: (ctx: { userId: string; db: SupabaseClient; body: Record<string, unknown> }) => Promise<Response>) {
  Deno.serve(async (req) => {
    if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
    try {
      if (req.method !== 'POST') throw new HttpError(405, 'method_not_allowed')
      const db = adminClient()
      const token = req.headers.get('Authorization')?.replace(/^Bearer /i, '')
      if (!token) throw new HttpError(401, 'unauthorized')
      const { data, error } = await db.auth.getUser(token)
      if (error || !data.user) throw new HttpError(401, 'unauthorized')
      const body = await req.json().catch(() => null)
      if (typeof body !== 'object' || body === null) throw new HttpError(400, 'bad_request')
      return await handler({ userId: data.user.id, db, body })
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.code }, e.status)
      console.error(e)
      return json({ error: 'server_error' }, 500)
    }
  })
}

/** Unwraps a Supabase result, throwing on error. */
export function must<T>(res: { data: T; error: unknown }): NonNullable<T> {
  if (res.error) throw res.error
  return res.data as NonNullable<T>
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function uuid(v: unknown): string {
  if (typeof v !== 'string' || !UUID.test(v)) throw new HttpError(400, 'bad_request')
  return v.toLowerCase()
}

export async function defaultModel(db: SupabaseClient, category: 'text' | 'image') {
  const row = must(await db.from('models').select('id, credits_charged').eq('category', category).eq('is_default', true).maybeSingle())
  if (!row) throw new Error(`No default ${category} model in the models table`)
  return row as { id: string; credits_charged: number }
}
