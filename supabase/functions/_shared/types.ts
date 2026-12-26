// Shared by the web app and the edge functions. No Deno or browser APIs in this file.
export type Address = 'm' | 'f' | 'n'
export type Interest = 'image' | 'write' | 'video' | 'time' | 'news' | 'learn'
export type Role = 'employee' | 'self_employed' | 'manager' | 'retired' | 'other'

export interface Tool {
  slug: string
  name: string
  category: string
  tags: string[]
  keywords: string[]
  description: string
  price: string
  difficulty: number
  hebrew_support: 'yes' | 'partial' | 'no'
  url: string
  guide_minutes: number
  guide_steps: string[]
}

export interface ReplyTool {
  slug: string
  reason: string
}

/** One answer from Dulty. 'create' offers to make the image here, in the studio. */
export interface Reply {
  kind: 'clarify' | 'recommend' | 'create' | 'answer'
  text: string
  tools: ReplyTool[]
  create?: { template: TemplateId; description: string }
}

export const TEMPLATES = {
  invitation: { label: 'הזמנה', en: 'a festive event invitation card' },
  greeting: { label: 'ברכה', en: 'a warm greeting card' },
  business_post: { label: 'פוסט לעסק', en: 'a clean square social media post for a small business' },
  profile: { label: 'תמונת פרופיל', en: 'a friendly profile picture illustration' },
  wallpaper: { label: 'רקע לטלפון', en: 'a calm phone wallpaper' },
  free: { label: 'חופשי', en: 'an image' },
} as const
export type TemplateId = keyof typeof TEMPLATES

export const STYLES = {
  festive: { label: 'חגיגי', en: 'festive, joyful, rich colors' },
  elegant: { label: 'אלגנטי', en: 'elegant, minimal, refined' },
  drawn: { label: 'מצויר', en: 'hand-drawn illustration' },
} as const
export type StyleId = keyof typeof STYLES

export const IMAGES_PER_REQUEST = 4
export const MAX_MESSAGE = 1000
export const MAX_DESCRIPTION = 600
