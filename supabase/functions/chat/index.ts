// Routing chat: need in, at most one question, then up to 3 tools from the approved catalog.
import { canClarify, parseReply, ruleBasedReply } from '../_shared/catalog.ts'
import { askJson, type ChatTurn } from '../_shared/llm.ts'
import { defaultModel, HttpError, json, must, serveUser, uuid } from '../_shared/server.ts'
import { MAX_MESSAGE, type Reply, TEMPLATES, type Tool } from '../_shared/types.ts'

const DAILY_LIMIT = 60
const ADDRESS = { m: 'לשון זכר יחיד (אתה)', f: 'לשון נקבה יחידה (את)', n: 'לשון רבים (אתם)' } as const

interface Profile {
  name: string
  address: 'm' | 'f' | 'n'
  role: Parameters<typeof ruleBasedReply>[3]['role']
  interests: Parameters<typeof ruleBasedReply>[3]['interests']
  current_tools: string[]
}

function instructions(profile: Profile, catalog: Tool[], clarify: boolean): string {
  const tools = catalog.map((t) => ({
    slug: t.slug, name: t.name, what: t.description, for: t.keywords, price: t.price, difficulty_1_to_3: t.difficulty, hebrew: t.hebrew_support,
  }))
  return `You are Dulty, a calm, neutral advisor who helps people aged 40+ find the right AI tool. You have no tool of your own to push and no favourites.
Write only in plain, warm, short Hebrew. Address the user in ${ADDRESS[profile.address]}.
Never use the Hebrew or English words for prompt, model, token or credits. No emoji, no markdown, no hype, no fear of missing out.

Reply with one JSON object and nothing else:
{"kind":"clarify"|"recommend"|"create"|"answer","text":string,"tools":[{"slug":string,"reason":string}],"create":{"template":string,"description":string}}

- recommend: 1 to 3 tools, best and simplest first. Use only slugs from the catalog below. "text" is one sentence that introduces them, "reason" is one short sentence on why the tool fits this request.
- create: the user wants a still image (invitation, greeting, post, picture). Dulty can make it here. Fill "create" with template (${Object.keys(TEMPLATES).join(', ')}) and a Hebrew description of the image. You may add up to 2 alternative tools.
- answer: small talk, thanks, or a follow-up question about tools already suggested. Up to 3 sentences.
- clarify: ${clarify ? 'only if you truly cannot choose without it. One short question.' : 'NOT allowed now. You already asked. Recommend with what you know.'}
Do not state prices or features that are not in the catalog. If nothing fits well, say so honestly and offer the closest tool.
The user already uses: ${profile.current_tools.join(', ') || 'unknown'}. Prefer a known tool when it fits the need, and say so.

Catalog:
${JSON.stringify(tools)}`
}

serveUser(async ({ userId, db, body }) => {
  const conversationId = uuid(body.conversation_id)
  const message = typeof body.message === 'string' ? body.message.trim() : ''
  if (!message || message.length > MAX_MESSAGE) throw new HttpError(400, 'bad_request')

  const dayAgo = new Date(Date.now() - 86_400_000).toISOString()
  const [conversation, history, profile, catalog, usage] = await Promise.all([
    db.from('conversations').select('user_id').eq('id', conversationId).maybeSingle(),
    db.from('messages').select('role, content, reply').eq('conversation_id', conversationId).eq('user_id', userId)
      .order('id', { ascending: false }).limit(12),
    db.from('profiles').select('name, address, role, interests, current_tools').eq('id', userId).single(),
    db.from('tools').select('*').eq('status', 'approved').order('name'),
    db.from('messages').select('id', { count: 'exact', head: true }).eq('user_id', userId).eq('role', 'user').gt('created_at', dayAgo),
  ])
  if (conversation.error) throw conversation.error
  if (conversation.data && conversation.data.user_id !== userId) throw new HttpError(404, 'not_found')
  if (usage.error) throw usage.error
  if ((usage.count ?? 0) >= DAILY_LIMIT) throw new HttpError(429, 'daily_limit')

  const me = must(profile) as Profile
  const tools = must(catalog) as Tool[]
  const past = (must(history) as { role: 'user' | 'assistant'; content: string; reply: Reply | null }[]).reverse()
  const replies = past.flatMap((m) => (m.reply ? [m.reply] : []))
  const clarify = canClarify(replies)

  const turns: ChatTurn[] = [
    { role: 'system', content: instructions(me, tools, clarify) },
    ...past.map((m) => ({ role: m.role, content: m.reply ? JSON.stringify(m.reply) : m.content })),
    { role: 'user', content: message },
  ]
  const { id: model } = await defaultModel(db, 'text')
  const reply = parseReply(await askJson(model, turns, 900), tools, clarify) ??
    ruleBasedReply([...past.filter((m) => m.role === 'user').map((m) => m.content), message], replies, tools, me)

  // Saved only after there is an answer, so a retry never duplicates the question.
  if (!conversation.data) {
    const { error } = await db.from('conversations').insert({ id: conversationId, user_id: userId, title: message.slice(0, 60) })
    if (error) throw error
  }
  const saved = must(
    await db.from('messages').insert([
      { conversation_id: conversationId, user_id: userId, role: 'user', content: message, reply: null },
      { conversation_id: conversationId, user_id: userId, role: 'assistant', content: reply.text, reply },
    ]).select('id, role'),
  )
  return json({ message_id: saved.find((m) => m.role === 'assistant')!.id, reply })
})
