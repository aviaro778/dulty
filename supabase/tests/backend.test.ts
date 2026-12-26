// Runs against the local stack ("npx supabase start") with fake text and image services. See README.
import { execFileSync } from 'node:child_process'
import { createServer, type Server } from 'node:http'
import { randomUUID } from 'node:crypto'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { afterAll, beforeAll, beforeEach, expect, test } from 'vitest'

const status = JSON.parse(execFileSync('npx', ['supabase', 'status', '-o', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }))
const make = (key: string) => createClient(status.API_URL, key, { auth: { persistSession: false } })
const admin = make(status.SERVICE_ROLE_KEY)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64')

let text: unknown
let images: 'ok' | 'partial' | 'fail'
let textCalls: { messages: { role: string; content: string }[] }[] = []
let imageCalls: { prompt: string }[] = []
let server: Server
let a: SupabaseClient
let b: SupabaseClient
let aId: string
let bId: string

async function signIn(phone: string) {
  const { data: users } = await admin.auth.admin.listUsers()
  const old = users.users.find((u) => u.phone === phone)
  if (old) await admin.auth.admin.deleteUser(old.id)
  const client = make(status.ANON_KEY)
  expect((await client.auth.signInWithOtp({ phone: `+${phone}` })).error).toBeNull()
  const { data, error } = await client.auth.verifyOtp({ phone: `+${phone}`, token: '123456', type: 'sms' })
  expect(error).toBeNull()
  return [client, data.user!.id] as const
}

async function invoke(client: SupabaseClient, name: string, body: object) {
  const { data, error } = await client.functions.invoke(name, { body })
  if (!error) return { status: 200, data }
  return { status: error.context.status as number, data: await error.context.json() }
}
const balance = async (client: SupabaseClient) => (await client.rpc('credit_balance')).data
const picture = (extra = {}) => ({ id: randomUUID(), template: 'invitation', style: 'festive', description: 'הזמנה ליום הולדת 50', ...extra })

beforeAll(async () => {
  server = createServer((req, res) => {
    let raw = ''
    req.on('data', (c) => (raw += c))
    req.on('end', () => {
      const send = (code: number, body: unknown) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(body))
      if (req.url === '/text/chat/completions') {
        textCalls.push(JSON.parse(raw))
        return text === 'down' ? send(503, {}) : send(200, { choices: [{ message: { content: typeof text === 'string' ? text : JSON.stringify(text) } }] })
      }
      if (req.url?.startsWith('/images/')) {
        imageCalls.push(JSON.parse(raw))
        if (images === 'fail') return send(500, { detail: 'boom' })
        const host = 'http://host.docker.internal:8787'
        return send(200, { images: [0, 1, 2, 3].map((i) => ({ url: `${host}/${images === 'partial' && i > 1 ? 'missing' : 'file.png'}` })) })
      }
      if (req.url === '/file.png') return res.writeHead(200, { 'content-type': 'image/png' }).end(PNG)
      if (req.url === '/models') {
        return send(200, { data: [{ id: 'test/new', name: 'New', pricing: { prompt: '0.000001', completion: '0.00001' } }, { id: 'openrouter/auto', pricing: { prompt: '-1', completion: '-1' } }] })
      }
      send(404, {})
    })
  })
  await new Promise<void>((r) => server.listen(8787, '0.0.0.0', r))
  ;[a, aId] = await signIn('972500000001')
  ;[b, bId] = await signIn('972500000002')
})
afterAll(async () => {
  await admin.from('models').delete().eq('id', 'test/new')
  for (const id of [aId, bId]) if (id) await admin.auth.admin.deleteUser(id)
  server.close()
})
beforeEach(() => {
  text = { kind: 'answer', text: 'שלום' }
  images = 'ok'
  textCalls = []
  imageCalls = []
})

test('a new user gets a profile and 10 trial credits', async () => {
  const { data } = await a.from('profiles').select('*')
  expect(data).toHaveLength(1)
  expect(data![0]).toMatchObject({ id: aId, address: 'n', plan: 'trial', update_channel: 'whatsapp' })
  expect(await balance(a)).toBe(10)
})

test('users can edit their answers but not their plan or credits', async () => {
  expect((await a.from('profiles').update({ name: 'מיכל', address: 'f', interests: ['video'] }).eq('id', aId)).error).toBeNull()
  expect((await a.from('profiles').update({ plan: 'plus' }).eq('id', aId)).error).not.toBeNull()
  expect((await a.from('profiles').update({ monthly_credits: 999 }).eq('id', aId)).error).not.toBeNull()
  expect((await a.from('credit_ledger').insert({ user_id: aId, delta: 100, reason: 'pack', balance_after: 110 })).error).not.toBeNull()
  for (const [fn, args] of [
    ['add_credits', { p_user: aId, p_delta: 100, p_reason: 'pack' }],
    ['finish_generation', { p_id: randomUUID(), p_paths: [] }],
    ['begin_generation', { p_id: randomUUID(), p_user: bId, p_template: 'free', p_style: 'drawn', p_description: 'x', p_model: null, p_count: 4, p_credits_per_image: 1 }],
    ['refund_stale_generations', {}],
    ['renew_credits', {}],
  ] as const) expect((await a.rpc(fn, args)).error, fn).not.toBeNull()
  expect(await balance(a)).toBe(10)
})

test('users cannot see or change each other', async () => {
  expect((await b.from('profiles').select('*').eq('id', aId)).data).toEqual([])
  await b.from('profiles').update({ name: 'x' }).eq('id', aId)
  expect((await a.from('profiles').select('name').single()).data!.name).toBe('מיכל')
  const { data: tool } = await a.from('tools').select('id').eq('slug', 'canva').single()
  expect((await a.from('saved_tools').insert({ tool_id: tool!.id })).error).toBeNull()
  expect((await b.from('saved_tools').select('*')).data).toEqual([])
  expect((await b.from('saved_tools').insert({ tool_id: tool!.id, user_id: aId })).error).not.toBeNull()
})

test('signed-out visitors read nothing', async () => {
  const anon = make(status.ANON_KEY)
  for (const table of ['profiles', 'tools', 'models', 'saved_tools', 'update_feedback', 'generations', 'credit_ledger', 'conversations', 'messages', 'weekly_updates']) {
    const { data } = await anon.from(table).select('*')
    expect(data ?? [], table).toEqual([])
  }
  expect((await invoke(anon, 'chat', { conversation_id: randomUUID(), message: 'היי' })).status).toBe(401)
})

test('only approved tools show, and only admins edit the catalog and models', async () => {
  await admin.from('tools').upsert({ slug: 'test-hidden', name: 'X', category: 'x', description: 'x', price: 'x', url: 'https://x.test', status: 'candidate' }, { onConflict: 'slug' })
  expect((await a.from('tools').select('slug').eq('slug', 'test-hidden')).data).toEqual([])
  await a.from('tools').update({ name: 'hacked' }).eq('slug', 'canva')
  expect((await admin.from('tools').select('name').eq('slug', 'canva').single()).data!.name).toBe('Canva')
  expect((await a.from('models').select('*')).data).toEqual([])
  await admin.auth.admin.updateUserById(bId, { app_metadata: { role: 'admin' } })
  await b.auth.refreshSession()
  expect((await b.from('tools').select('slug').eq('slug', 'test-hidden')).data).toHaveLength(1)
  expect((await b.from('models').select('id')).data!.length).toBeGreaterThan(0)
  await admin.auth.admin.updateUserById(bId, { app_metadata: { role: null } })
  await b.auth.refreshSession()
  await admin.from('tools').delete().eq('slug', 'test-hidden')
})

test('chat keeps catalog tools only, asks at most once, and stays private', async () => {
  const conversation_id = randomUUID()
  text = { kind: 'clarify', text: 'מאיפה החומרים?' }
  const first = await invoke(a, 'chat', { conversation_id, message: 'סרטון לבר מצווה' })
  expect(first.data.reply).toMatchObject({ kind: 'clarify', text: 'מאיפה החומרים?' })
  expect(textCalls[0].messages[0].content).toContain('לשון נקבה')

  // The service tries to ask again: Dulty recommends instead.
  text = { kind: 'clarify', text: 'ועוד שאלה?' }
  const second = await invoke(a, 'chat', { conversation_id, message: 'תמונות מהטלפון' })
  expect(second.data.reply.kind).toBe('recommend')
  expect(second.data.reply.tools.map((t: { slug: string }) => t.slug)).toContain('capcut')

  text = { kind: 'recommend', text: 'הנה', tools: [{ slug: 'made-up', reason: 'x' }, { slug: 'canva', reason: 'מתאים' }, { slug: 'canva', reason: 'שוב' }] }
  const third = await invoke(a, 'chat', { conversation_id, message: 'משהו אחר' })
  expect(third.data.reply.tools).toEqual([{ slug: 'canva', reason: 'מתאים' }])

  const { data } = await a.from('messages').select('role, helpful').eq('conversation_id', conversation_id).order('id')
  expect(data!.map((m) => m.role)).toEqual(['user', 'assistant', 'user', 'assistant', 'user', 'assistant'])
  expect((await a.from('messages').update({ helpful: true }).eq('id', third.data.message_id)).error).toBeNull()
  expect((await a.from('messages').update({ content: 'x' }).eq('id', third.data.message_id)).error).not.toBeNull()
  expect((await b.from('messages').select('*').eq('conversation_id', conversation_id)).data).toEqual([])
  expect((await invoke(b, 'chat', { conversation_id, message: 'היי' })).status).toBe(404)
})

test('chat saves nothing when the text service is down', async () => {
  text = 'down'
  const conversation_id = randomUUID()
  const res = await invoke(a, 'chat', { conversation_id, message: 'היי' })
  expect(res).toEqual({ status: 500, data: { error: 'server_error' } })
  expect((await a.from('conversations').select('*').eq('id', conversation_id)).data).toEqual([])
})

test('studio: charge, deliver, refund, refuse', async () => {
  text = { allowed: true, wording: 'A festive card', tip: 'הזמנה חגיגית' }
  const ok = picture()
  const done = await invoke(a, 'generate-image', ok)
  expect(done.data).toMatchObject({ id: ok.id, tip: 'הזמנה חגיגית', refunded: 0 })
  expect(done.data.paths).toHaveLength(4)
  expect(await balance(a)).toBe(6)
  expect((await a.storage.from('generations').download(done.data.paths[0])).error).toBeNull()
  expect((await b.storage.from('generations').download(done.data.paths[0])).error).not.toBeNull()

  expect((await invoke(a, 'generate-image', ok)).status).toBe(409)
  expect(await balance(a)).toBe(6)

  images = 'fail'
  expect((await invoke(a, 'generate-image', picture())).data).toEqual({ error: 'failed' })
  expect(await balance(a)).toBe(6)

  text = { allowed: false }
  expect((await invoke(a, 'generate-image', picture())).status).toBe(422)
  expect(await balance(a)).toBe(6)

  images = 'partial'
  text = 'down' // falls back to the basic wording
  const partial = await invoke(a, 'generate-image', picture())
  expect(partial.data.paths).toHaveLength(2)
  expect(partial.data.refunded).toBe(2)
  expect(await balance(a)).toBe(4)

  // "More like this" reuses the wording, and only for its owner.
  images = 'ok'
  imageCalls = []
  await invoke(a, 'generate-image', picture({ based_on: ok.id }))
  expect(imageCalls[0].prompt).toBe('A festive card')
  expect((await invoke(b, 'generate-image', picture({ based_on: ok.id }))).status).toBe(404)
  expect(await balance(a)).toBe(0)
  expect((await invoke(a, 'generate-image', picture())).status).toBe(402)
})

test('two requests at once cannot spend the same credits', async () => {
  text = { allowed: true, wording: 'x', tip: 'x' }
  const results = await Promise.all([1, 2, 3, 4].map(() => invoke(b, 'generate-image', picture())))
  expect(results.map((r) => r.status).sort()).toEqual([200, 200, 402, 402])
  expect(await balance(b)).toBe(2)
})

test('stuck generations are refunded once; payments and renewals are safe to repeat', async () => {
  const id = randomUUID()
  await admin.rpc('add_credits', { p_user: bId, p_delta: 50, p_reason: 'pack', p_external_ref: `t-${id}` })
  await admin.rpc('add_credits', { p_user: bId, p_delta: 50, p_reason: 'pack', p_external_ref: `t-${id}` })
  expect(await balance(b)).toBe(52)
  await admin.rpc('begin_generation', { p_id: id, p_user: bId, p_template: 'free', p_style: 'drawn', p_description: 'x', p_model: null, p_count: 4, p_credits_per_image: 1 })
  expect(await balance(b)).toBe(48)
  await admin.from('generations').update({ created_at: new Date(Date.now() - 3_600_000).toISOString() }).eq('id', id)
  await admin.rpc('refund_stale_generations')
  await admin.rpc('refund_stale_generations')
  expect((await admin.rpc('finish_generation', { p_id: id, p_paths: ['late.png'] })).data).toBe(false)
  expect(await balance(b)).toBe(52)

  await admin.from('profiles').update({ plan: 'plus', monthly_credits: 80, renews_at: new Date(Date.now() - 1000).toISOString() }).eq('id', bId)
  await admin.rpc('renew_credits')
  await admin.rpc('renew_credits')
  expect(await balance(b)).toBe(80)
})

test('model sync adds candidates only, and needs the secret', async () => {
  const call = (secret: string) => fetch(`${status.API_URL}/functions/v1/sync-models`, { method: 'POST', headers: { 'x-sync-secret': secret, apikey: status.ANON_KEY } })
  expect((await call('wrong')).status).toBe(401)
  expect(await (await call('test-secret')).json()).toMatchObject({ added: 1 })
  expect(await (await call('test-secret')).json()).toEqual({ added: 0, changed: 0 })
  const { data } = await admin.from('models').select('*').eq('id', 'test/new').single()
  expect(data).toMatchObject({ status: 'candidate', is_default: false, cost_per_call: 0.006 })
})

test('deleting an account removes files and rows', async () => {
  const { data } = await a.from('generations').select('image_paths').neq('image_paths', '{}').limit(1).single()
  expect((await invoke(a, 'delete-account', {})).status).toBe(400)
  expect((await invoke(a, 'delete-account', { confirm: true })).data).toEqual({ ok: true })
  expect((await admin.storage.from('generations').download(data!.image_paths[0])).error).not.toBeNull()
  expect((await admin.from('profiles').select('id').eq('id', aId)).data).toEqual([])
  expect((await admin.from('credit_ledger').select('id').eq('user_id', aId)).data).toEqual([])
})
