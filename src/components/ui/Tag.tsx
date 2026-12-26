import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

export function Tag({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'notice' | 'quiet' }) {
  return (
    <span
      className={cx(
        'type-caption shrink-0 rounded-pill px-3 py-1 whitespace-nowrap',
        tone === 'success' && 'bg-success-soft text-success',
        tone === 'notice' && 'bg-notice-soft text-notice',
        tone === 'quiet' && 'border border-line bg-surface text-ink-2',
      )}
    >
      {children}
    </span>
  )
}
