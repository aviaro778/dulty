// Runs the whole app in the browser, with no server and no cost. Used when Supabase is not configured.
import { ruleBasedReply } from '@shared/catalog.ts'
import { IMAGES_PER_REQUEST, STYLES, type Tool } from '@shared/types.ts'
import catalog from '../../../supabase/seed/tools.json'
import { demoImages } from './demo-images'
import { type Api, ApiError, type Feedback, type ImageRequest, type Message, type Profile, type User } from './types'

const KEY = 'dulty:demo'
const POOL = ['notebooklm', 'suno', 'perplexity', 'capcut', 'gamma', 'google-photos']
const DAY = 86_400_000

interface State {
  user: User
  profile: Profile
  balance: number
  saved: string[]
  feedback: Feedback[]
  chats: Record<string, Message[]>
  generations: ImageRequest[]
  nextId: number
}

function weekStart() {
  const d = new Date()
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() - d.getDay())
  return d.toISOString()
}

const newState = (user: Partial<User>): State => ({
  user: { id: 'demo', email: null, phone: null, ...user },
  profile: {
    name: '', address: 'n', role: null, current_tools: [], interests: [], update_channel: 'whatsapp', update_contact: null,
    update_slot: 'sun_morning', onboarded_at: null, plan: 'trial', monthly_credits: 10, renews_at: new Date(Date.now() + 7 * DAY).toISOString(),
  },
  balance: 10,
  saved: [],
  feedback: [],
  chats: {},
  generations: [],
  nextId: 1,
})

export function createDemoApi(storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = localStorage, delay = 700): Api {
  const tools = catalog as Tool[]
  let state: State | null = JSON.parse(storage.getItem(KEY) ?? 'null')
  const listeners = new Set<(u: User | null) => void>()
  const wait = (ms = delay) => new Promise((r) => setTimeout(r, ms))

  function me(): State {
    if (!state) throw new ApiError('server_error')
    return state
  }
  function save() {
    if (state) storage.setItem(KEY, JSON.stringify(state))
    else storage.removeItem(KEY)
  }
  function signIn(user: Partial<User>) {
    state = newState(user)
    save()
    listeners.forEach((l) => l(state!.user))
  }
  async function signOut() {
    state = null
    save()
    listeners.forEach((l) => l(null))
  }
  const toGeneration = (g: ImageRequest) => ({
    id: g.id, template: g.template, style: g.style, description: g.description,
    tip: `${g.description}. סגנון: ${STYLES[g.style].label}.`, images: demoImages(g), refunded: 0,
  })

  return {
    demo: true,
    onUser(cb) {
      listeners.add(cb)
      cb(state?.user ?? null)
      return () => listeners.delete(cb)
    },
    async signInWithGoogle() { signIn({ email: 'demo@example.com' }) },
    async sendCode() { await wait() },
    async verifyCode(phone, code) {
      await wait()
      if (!/^\d{6}$/.test(code)) throw new ApiError('bad_code')
      signIn({ phone })
    },
    signOut,
    deleteAccount: signOut,

    async getProfile() { return { ...me().profile } },
    async updateProfile(patch) {
      Object.assign(me().profile, patch)
      save()
      return { ...me().profile }
    },
    async getBalance() { return me().balance },
    async addPack() {
      me().balance += 50
      save()
      return true
    },

    async getTools() { return tools },
    async getWeekly() { return { week_start: weekStart(), tool_slugs: POOL } },
    async getSaved() { return [...me().saved] },
    async setSaved(slug, saved) {
      const s = me()
      s.saved = [...(saved ? [slug] : []), ...s.saved.filter((x) => x !== slug)]
      save()
    },
    async getFeedback() { return [...me().feedback] },
    async setFeedback(slug, value) {
      const s = me()
      s.feedback = s.feedback.filter((f) => f.slug !== slug)
      if (value) s.feedback.push({ slug, value, created_at: new Date().toISOString() })
      save()
    },

    async getMessages(id) { return [...(me().chats[id] ?? [])] },
    async sendMessage(id, content) {
      await wait()
      const s = me()
      const past = s.chats[id] ?? []
      const requests = [...past.filter((m) => m.role === 'user').map((m) => m.content), content]
      const reply = ruleBasedReply(requests, past.flatMap((m) => m.reply ?? []), tools, s.profile)
      const answer: Message = { id: s.nextId + 1, role: 'assistant', content: reply.text, reply, helpful: null }
      s.chats[id] = [...past, { id: s.nextId, role: 'user', content, reply: null, helpful: null }, answer]
      s.nextId += 2
      save()
      return answer
    },
    async rateMessage(id, helpful) {
      for (const m of Object.values(me().chats).flat()) if (m.id === id) m.helpful = helpful
      save()
    },

    async createImages(request) {
      const s = me()
      if (s.balance < IMAGES_PER_REQUEST) throw new ApiError('insufficient')
      await wait(delay * 2)
      s.balance -= IMAGES_PER_REQUEST
      s.generations.unshift(request)
      save()
      return toGeneration(request)
    },
    async getGallery() { return me().generations.map(toGeneration) },
  }
}
