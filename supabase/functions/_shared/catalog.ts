// Picking tools from the approved catalog. Pure functions, used by the web app, the edge functions and tests.
import type { Interest, Reply, Role, Tool } from './types.ts'
import { TEMPLATES, type TemplateId } from './types.ts'

const ROLE_TAG: Record<Role, string | null> = {
  employee: 'work',
  self_employed: 'business',
  manager: 'work',
  retired: 'leisure',
  other: null,
}

export interface Taste {
  role: Role | null
  interests: Interest[]
}

export function tasteScore(tool: Tool, taste: Taste): number {
  let score = taste.interests.filter((i) => tool.tags.includes(i)).length * 3
  const roleTag = taste.role && ROLE_TAG[taste.role]
  if (roleTag && tool.tags.includes(roleTag)) score += 1
  return score - (tool.difficulty - 1)
}

/** The 3 tools of this week for one person: best match first, known and dismissed tools left out. */
export function pickWeekly(
  catalog: Tool[],
  pool: string[],
  taste: Taste & { currentTools: string[] },
  dismissed: string[],
): Tool[] {
  const skip = new Set([...taste.currentTools, ...dismissed])
  const rank = (tools: Tool[]) =>
    tools
      .map((tool, i) => ({ tool, i, score: tasteScore(tool, taste) }))
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .map((x) => x.tool)
  const inPool = pool.flatMap((slug) => catalog.find((t) => t.slug === slug) ?? [])
  const rest = catalog.filter((t) => !pool.includes(t.slug))
  return [...rank(inPool), ...rank(rest)].filter((t) => !skip.has(t.slug)).slice(0, 3)
}

// Hebrew glues ל, ה, ב, ו, מ, ש, כ to the next word, so compare word endings without them.
const words = (text: string) => text.split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const hasWord = (textWords: string[], keyword: string) =>
  textWords.some((w) => w === keyword || (w.endsWith(keyword) && /^[להבומשכ]{1,2}$/.test(w.slice(0, -keyword.length))))

function mentions(text: string, keyword: string): boolean {
  return keyword.includes(' ') ? text.includes(keyword) : hasWord(words(text), keyword)
}

export function matchTools(text: string, catalog: Tool[], taste: Taste): Tool[] {
  return catalog
    .map((tool, i) => ({
      tool,
      i,
      hits: tool.keywords.filter((k) => mentions(text, k)).length + (text.toLowerCase().includes(tool.name.toLowerCase()) ? 3 : 0),
    }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits || tasteScore(b.tool, taste) - tasteScore(a.tool, taste) || a.i - b.i)
    .slice(0, 3)
    .map((x) => x.tool)
}

const IMAGE_WORDS: [string, TemplateId][] = [
  ['הזמנה', 'invitation'],
  ['ברכה', 'greeting'],
  ['פוסט', 'business_post'],
  ['פרופיל', 'profile'],
  ['רקע', 'wallpaper'],
  ['תמונה', 'free'],
  ['ציור', 'free'],
]

/** Request words about making an image, and the studio template that fits. */
export function imageTemplate(text: string): TemplateId | null {
  return IMAGE_WORDS.find(([w]) => mentions(text, w))?.[1] ?? null
}

/** Only one clarifying question per request: it opens again after Dulty has given an answer. */
export function canClarify(previous: Reply[]): boolean {
  return previous.at(-1)?.kind !== 'clarify'
}

/** Rule-based answer. Runs the demo, and stands in when the language service returns something unusable. */
export function ruleBasedReply(requests: string[], previous: Reply[], catalog: Tool[], taste: Taste): Reply {
  const latest = requests.at(-1) ?? ''
  // After a clarifying question, the original request still matters.
  const text = canClarify(previous) ? latest : requests.slice(-2).join(' ')
  const matched = matchTools(text, catalog, taste)
  const toReply = (tools: Tool[]) => tools.map((t) => ({ slug: t.slug, reason: t.description }))
  const template = imageTemplate(text)
  const aboutVideo = mentions(text, 'סרטון') || mentions(text, 'וידאו')
  if (template && !aboutVideo) {
    return {
      kind: 'create',
      text: 'בשמחה. אפשר ליצור את זה כאן, או להכין לבד בכלי אחר:',
      tools: toReply(matched.slice(0, 2)),
      create: { template, description: text },
    }
  }
  if (matched.length === 0 && canClarify(previous)) {
    return { kind: 'clarify', text: 'שאלה אחת כדי לדייק: מה אמור לצאת בסוף? למשל טקסט, תמונה, סרטון או תשובה לשאלה.', tools: [] }
  }
  const tools = matched.length ? matched : [...catalog].sort((a, b) => tasteScore(b, taste) - tasteScore(a, taste)).slice(0, 3)
  return {
    kind: 'recommend',
    text: tools.length === 1 ? 'יש כלי אחד שמתאים לזה:' : 'הנה כמה דרכים טובות. הראשונה הכי פשוטה להתחלה:',
    tools: toReply(tools),
  }
}

/** Turns raw service output into a safe Reply, or null if it cannot be used. Unknown tools are dropped. */
export function parseReply(raw: unknown, catalog: Tool[], clarifyAllowed: boolean): Reply | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  const text = typeof r.text === 'string' ? r.text.trim().slice(0, 1200) : ''
  if (!text) return null
  const seen = new Set<string>()
  const tools = (Array.isArray(r.tools) ? r.tools : [])
    .flatMap((t: { slug?: unknown; reason?: unknown } | null) => {
      const tool = catalog.find((c) => c.slug === t?.slug)
      if (!tool || seen.has(tool.slug)) return []
      seen.add(tool.slug)
      const reason = typeof t?.reason === 'string' && t.reason.trim() ? t.reason.trim().slice(0, 300) : tool.description
      return [{ slug: tool.slug, reason }]
    })
    .slice(0, 3)
  switch (r.kind) {
    case 'clarify':
      return clarifyAllowed ? { kind: 'clarify', text, tools: [] } : null
    case 'recommend':
      return tools.length ? { kind: 'recommend', text, tools } : null
    case 'create': {
      const c = (r.create ?? {}) as { template?: unknown; description?: unknown }
      const template = typeof c.template === 'string' && Object.hasOwn(TEMPLATES, c.template) ? (c.template as TemplateId) : 'free'
      const description = typeof c.description === 'string' ? c.description.trim().slice(0, 600) : ''
      return description ? { kind: 'create', text, tools: tools.slice(0, 2), create: { template, description } } : null
    }
    case 'answer':
      return { kind: 'answer', text, tools: [] }
    default:
      return null
  }
}
