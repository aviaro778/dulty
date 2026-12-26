import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { cx } from '@/lib/cx'

interface Props {
  children: ReactNode
  /** One primary per screen. */
  variant?: 'primary' | 'secondary' | 'ghost'
  icon?: LucideIcon
  trailingIcon?: LucideIcon
  disabled?: boolean
  busy?: boolean
  type?: 'button' | 'submit'
  className?: string
  onClick?: () => void
  /** A screen in the app. */
  to?: string
  state?: unknown
  /** An external address, opened in a new tab. */
  href?: string
}

const BASE =
  'inline-flex w-full items-center justify-center gap-2 rounded-button px-4 text-center transition-opacity active:opacity-80 disabled:active:opacity-100'
const VARIANTS = {
  primary: 'min-h-button bg-primary text-surface active:bg-primary-pressed disabled:bg-primary-disabled',
  secondary: 'min-h-button-sm border-[1.5px] border-line-strong bg-surface text-ink disabled:text-muted',
  ghost: 'min-h-button-sm text-primary disabled:text-muted',
}

export function Button({ children, variant = 'primary', icon: Icon, trailingIcon: Trailing, disabled, busy, type = 'button', className, onClick, to, state, href }: Props) {
  const classes = cx(BASE, VARIANTS[variant], className)
  const content = (
    <>
      {Icon && <Icon size={20} strokeWidth={2} aria-hidden />}
      <span className="font-semibold">{children}</span>
      {Trailing && <Trailing size={20} strokeWidth={2} aria-hidden />}
    </>
  )
  if (to) return <Link to={to} state={state} className={classes}>{content}</Link>
  if (href) return <a href={href} target="_blank" rel="noreferrer" className={classes}>{content}</a>
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy} onClick={onClick} className={classes}>
      {content}
    </button>
  )
}
