import type { Address, Interest, Reply, Role, StyleId, TemplateId, Tool } from '@shared/types.ts'

export type Plan = 'trial' | 'basic' | 'plus'
export type Channel = 'whatsapp' | 'email'
export type Slot = 'sun_morning' | 'thu_evening' | 'fri_morning'
export type FeedbackValue = 'tried' | 'not_relevant'

export interface User {
  id: string
  email: string | null
  phone: string | null
}

export interface ProfileEdit {
  name: string
  address: Address
  role: Role | null
  current_tools: string[]
  interests: Interest[]
  update_channel: Channel
  update_contact: string | null
  update_slot: Slot
  onboarded_at: string | null
}
export interface Profile extends ProfileEdit {
  plan: Plan
  monthly_credits: number
  renews_at: string
}

export interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
  reply: Reply | null
  helpful: boolean | null
}

export interface Feedback {
  slug: string
  value: FeedbackValue
  created_at: string
}

export interface ImageRequest {
  id: string
  template: TemplateId
  style: StyleId
  description: string
  based_on?: string
}
export interface Generation extends Omit<ImageRequest, 'based_on'> {
  tip: string
  images: string[]
  /** Images that did not arrive and were returned to the balance. */
  refunded: number
}

export type ApiErrorCode =
  | 'offline' | 'server_error' | 'failed' | 'refused' | 'insufficient' | 'daily_limit' | 'bad_code' | 'too_many'
export class ApiError extends Error {
  constructor(public code: ApiErrorCode) {
    super(code)
  }
}

export interface Api {
  demo: boolean
  /** Calls back with the current user right away, then on every change. */
  onUser(cb: (user: User | null) => void): () => void
  signInWithGoogle(): Promise<void>
  sendCode(phone: string): Promise<void>
  verifyCode(phone: string, code: string): Promise<void>
  signOut(): Promise<void>
  deleteAccount(): Promise<void>

  getProfile(): Promise<Profile>
  updateProfile(patch: Partial<ProfileEdit>): Promise<Profile>
  getBalance(): Promise<number>
  /** False when purchases are not open yet. */
  addPack(): Promise<boolean>

  getTools(): Promise<Tool[]>
  getWeekly(): Promise<{ week_start: string; tool_slugs: string[] }>
  getSaved(): Promise<string[]>
  setSaved(slug: string, saved: boolean): Promise<void>
  getFeedback(): Promise<Feedback[]>
  setFeedback(slug: string, value: FeedbackValue | null): Promise<void>

  getMessages(conversationId: string): Promise<Message[]>
  sendMessage(conversationId: string, text: string): Promise<Message>
  rateMessage(id: number, helpful: boolean): Promise<void>

  createImages(request: ImageRequest): Promise<Generation>
  getGallery(): Promise<Generation[]>
}
