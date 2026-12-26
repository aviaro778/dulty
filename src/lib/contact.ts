/** Israeli or international phone number to E.164, or null. "050-123 4567" -> "+972501234567" */
export function normalizePhone(input: string): string | null {
  const s = input.replace(/[\s\-().\u200e\u200f\u202a-\u202e]/g, '')
  if (/^05\d{8}$/.test(s)) return `+972${s.slice(1)}`
  if (/^(\+|00)?9720?5\d{8}$/.test(s)) return `+972${s.slice(-9)}`
  if (/^(\+|00)[1-9]\d{7,14}$/.test(s) && !/^(\+|00)972/.test(s)) return `+${s.replace(/^(\+|00)/, '')}`
  return null
}

export const displayPhone = (e164: string) =>
  /^\+9725\d{8}$/.test(e164) ? `0${e164.slice(4, 6)}-${e164.slice(6)}` : e164

export function normalizeEmail(input: string): string | null {
  const s = input.trim()
  return s.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null
}
