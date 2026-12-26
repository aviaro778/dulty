import type { Interest, Role, Tool } from '@shared/types.ts'
import { Clock, GraduationCap, Image, type LucideIcon, PenLine, Sparkles, Video } from 'lucide-react'
import type { Plan, Slot } from './api/types'
import type { T } from './t'

export const ROLES: Role[] = ['employee', 'self_employed', 'manager', 'retired', 'other']
export const roleLabel = (role: Role, t: T) =>
  ({
    employee: t('שכיר', 'שכירה', 'שכיר/ה'),
    self_employed: t('עצמאי או בעל עסק', 'עצמאית או בעלת עסק', 'עצמאי/ת או בעל/ת עסק'),
    manager: t('מנהל בארגון', 'מנהלת בארגון', 'מנהל/ת בארגון'),
    retired: 'בפנסיה',
    other: 'משהו אחר',
  })[role]

export const KNOWN_TOOLS = [
  { slug: 'chatgpt', name: 'ChatGPT' },
  { slug: 'gemini', name: 'Gemini' },
  { slug: 'canva', name: 'Canva' },
  { slug: 'claude', name: 'Claude' },
  { slug: 'copilot', name: 'Copilot' },
]

interface InterestOption {
  key: Interest
  goal: string
  example: string
  icon: LucideIcon
  /** Where the home button leads: a screen, or an opening line for the chat. */
  to?: string
  ask?: string
}
export const INTERESTS: InterestOption[] = [
  { key: 'image', goal: 'ליצור תמונות והזמנות', example: 'ליצור תמונה', icon: Image, to: '/studio' },
  { key: 'video', goal: 'לעשות סרטונים', example: 'לעשות סרטון', icon: Video, ask: 'אני רוצה לעשות סרטון' },
  { key: 'write', goal: 'לכתוב מכתבים ופוסטים', example: 'לכתוב מכתב', icon: PenLine, ask: 'אני רוצה לכתוב מכתב' },
  { key: 'news', goal: 'להבין מה חדש', example: 'מה חדש השבוע', icon: Sparkles, to: '/news' },
  { key: 'time', goal: 'לחסוך זמן בעבודה', example: 'לחסוך זמן', icon: Clock, ask: 'אני רוצה לחסוך זמן בעבודה' },
  { key: 'learn', goal: 'ללמוד צעד אחרי צעד', example: 'ללמוד כלי', icon: GraduationCap, ask: 'אני רוצה ללמוד להשתמש בכלי חדש' },
]
export const orderedInterests = (chosen: Interest[]) => [
  ...chosen.flatMap((k) => INTERESTS.find((i) => i.key === k) ?? []),
  ...INTERESTS.filter((i) => !chosen.includes(i.key)),
]

export const SLOTS: { key: Slot; label: string; day: string }[] = [
  { key: 'sun_morning', label: 'ראשון בבוקר', day: 'ראשון' },
  { key: 'thu_evening', label: 'חמישי בערב', day: 'חמישי' },
  { key: 'fri_morning', label: 'שישי בבוקר', day: 'שישי' },
]

// Prices are drafts, not a decision.
export const PLANS: Record<Plan, string> = {
  trial: 'ניסיון חינם · 7 ימים',
  basic: 'מסלול בסיס · ₪39 לחודש',
  plus: 'מסלול פלוס · ₪49 לחודש',
}
export const PACK = { credits: 50, price: '₪15' }

export const difficultyLabel = (d: number) => ['קל', 'בינוני', 'מתקדם'][d - 1] ?? 'קל'
export const hebrewLabel = (h: Tool['hebrew_support']) => ({ yes: 'מלאה', partial: 'חלקית', no: 'אין' })[h]
export const toolMeta = (tool: Tool) =>
  [tool.price, difficultyLabel(tool.difficulty), tool.hebrew_support === 'no' ? 'בלי עברית' : `עברית ${hebrewLabel(tool.hebrew_support)}`].join(' · ')
export const shortDate = (iso: string) => {
  const d = new Date(iso)
  return `${d.getDate()}.${d.getMonth() + 1}`
}
