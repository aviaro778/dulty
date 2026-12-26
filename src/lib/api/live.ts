import type { Tool } from '@shared/types.ts'
import { createClient, type User as AuthUser } from '@supabase/supabase-js'
import { type Api, ApiError, type ApiErrorCode, type Feedback, type Generation, type Message, type Profile } from './types'

const PROFILE_COLUMNS =
  'name, address, role, current_tools, interests, update_channel, update_contact, update_slot, onboarded_at, plan, monthly_credits, renews_at'
const LINK_SECONDS = 60 * 60 * 24 * 7
const KNOWN_ERRORS: ApiErrorCode[] = ['failed', 'refused', 'insufficient', 'daily_limit']

export function createLiveApi(url: string, anonKey: string): Api {
  const db = createClient(url, anonKey)
  let userId = ''
  let catalog: Promise<(Tool & { id: string })[]> | null = null

  const toUser = (u: AuthUser | null | undefined) =>
    u ? { id: u.id, email: u.email || null, phone: u.phone ? `+${u.phone.replace(/^\+/, '')}` : null } : null

  function must<T>(res: { data: T; error: unknown }): NonNullable<T> {
    if (res.error || res.data === null) throw res.error ?? new ApiError('server_error')
    return res.data as NonNullable<T>
  }
  function check(res: { error: unknown }) {
    if (res.error) throw res.error
  }

  async function invoke<T>(name: string, body: object): Promise<T> {
    const { data, error } = await db.functions.invoke(name, { body })
    if (!error) return data as T
    if (!(error.context instanceof Response)) throw new ApiError('offline')
    const code = (await error.context.json().catch(() => null))?.error
    throw new ApiError(KNOWN_ERRORS.includes(code) ? code : 'server_error')
  }

  function tools() {
    catalog ??= (async () => must(await db.from('tools').select('*').eq('status', 'approved').order('name')) as (Tool & { id: string })[])()
    catalog.catch(() => (catalog = null))
    return catalog
  }
  async function toolId(slug: string) {
    const tool = (await tools()).find((t) => t.slug === slug)
    if (!tool) throw new ApiError('server_error')
    return tool.id
  }

  /** Swaps private storage paths for temporary links. */
  async function withLinks(rows: (Omit<Generation, 'images'> & { paths: string[] })[]): Promise<Generation[]> {
    const paths = rows.flatMap((r) => r.paths)
    if (!paths.length) return []
    const links = must(await db.storage.from('generations').createSignedUrls(paths, LINK_SECONDS))
    const byPath = new Map(links.map((l) => [l.path, l.signedUrl]))
    return rows.map(({ paths, ...row }) => ({ ...row, images: paths.flatMap((p) => byPath.get(p) || []) }))
  }

  return {
    demo: false,

    onUser(cb) {
      const { data } = db.auth.onAuthStateChange((_event, session) => {
        const user = toUser(session?.user)
        userId = user?.id ?? ''
        cb(user)
      })
      return () => data.subscription.unsubscribe()
    },
    async signInWithGoogle() {
      check(await db.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: new URL(import.meta.env.BASE_URL, window.location.origin).href } }))
    },
    async sendCode(phone) {
      const { error } = await db.auth.signInWithOtp({ phone })
      if (error) throw new ApiError(error.status === 429 ? 'too_many' : 'server_error')
    },
    async verifyCode(phone, token) {
      const { error } = await db.auth.verifyOtp({ phone, token, type: 'sms' })
      if (error) throw new ApiError(error.status === 429 ? 'too_many' : error.status && error.status < 500 ? 'bad_code' : 'server_error')
    },
    async signOut() {
      // Local scope works offline too, and leaves other devices signed in.
      check(await db.auth.signOut({ scope: 'local' }))
    },
    async deleteAccount() {
      await invoke('delete-account', { confirm: true })
      await db.auth.signOut({ scope: 'local' })
    },

    async getProfile() {
      return must(await db.from('profiles').select(PROFILE_COLUMNS).eq('id', userId).single()) as Profile
    },
    async updateProfile(patch) {
      return must(await db.from('profiles').update(patch).eq('id', userId).select(PROFILE_COLUMNS).single()) as Profile
    },
    async getBalance() {
      return must(await db.rpc('credit_balance')) as number
    },
    // The payment provider is not chosen yet. When it is, open its checkout here;
    // its webhook calls add_credits() on the server.
    async addPack() {
      return false
    },

    getTools: tools,
    async getWeekly() {
      const row = must(await db.from('weekly_updates').select('week_start, tool_slugs').eq('status', 'approved')
        .lte('week_start', new Date().toISOString().slice(0, 10)).order('week_start', { ascending: false }).limit(1))[0]
      // No approved update yet: the catalog itself is the pool.
      return row ?? { week_start: new Date().toISOString().slice(0, 10), tool_slugs: [] }
    },
    async getSaved() {
      const rows = must(await db.from('saved_tools').select('tools(slug)').order('created_at', { ascending: false })) as unknown as { tools: { slug: string } | null }[]
      return rows.flatMap((r) => r.tools?.slug ?? [])
    },
    async setSaved(slug, saved) {
      const tool_id = await toolId(slug)
      check(saved
        ? await db.from('saved_tools').upsert({ tool_id, user_id: userId })
        : await db.from('saved_tools').delete().eq('tool_id', tool_id).eq('user_id', userId))
    },
    async getFeedback() {
      const rows = must(await db.from('update_feedback').select('value, created_at, tools(slug)')) as unknown as (Omit<Feedback, 'slug'> & { tools: { slug: string } | null })[]
      return rows.flatMap((r) => (r.tools ? [{ slug: r.tools.slug, value: r.value, created_at: r.created_at }] : []))
    },
    async setFeedback(slug, value) {
      const tool_id = await toolId(slug)
      check(value
        ? await db.from('update_feedback').upsert({ tool_id, user_id: userId, value, created_at: new Date().toISOString() })
        : await db.from('update_feedback').delete().eq('tool_id', tool_id).eq('user_id', userId))
    },

    async getMessages(conversationId) {
      return must(await db.from('messages').select('id, role, content, reply, helpful').eq('conversation_id', conversationId).order('id')) as Message[]
    },
    async sendMessage(conversation_id, message) {
      const { message_id, reply } = await invoke<{ message_id: number; reply: NonNullable<Message['reply']> }>('chat', { conversation_id, message })
      return { id: message_id, role: 'assistant', content: reply.text, reply, helpful: null }
    },
    async rateMessage(id, helpful) {
      check(await db.from('messages').update({ helpful }).eq('id', id))
    },

    async createImages(request) {
      const out = await invoke<{ paths: string[]; tip: string; refunded: number }>('generate-image', request)
      const { based_on: _, ...rest } = request
      return (await withLinks([{ ...rest, ...out }]))[0]
    },
    async getGallery() {
      const rows = must(await db.from('generations').select('id, template, style, description, tip, image_paths')
        .eq('status', 'done').order('created_at', { ascending: false }).limit(50))
      return withLinks(rows.map(({ image_paths, tip, ...r }) => ({ ...r, tip: tip ?? '', paths: image_paths, refunded: 0 })))
    },
  }
}
