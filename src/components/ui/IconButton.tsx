import type { LucideIcon } from 'lucide-react'
import { cx } from '@/lib/cx'

interface Props {
  icon: LucideIcon
  label: string
  onClick: () => void
  pressed?: boolean
  className?: string
}

export function IconButton({ icon: Icon, label, onClick, pressed, className }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pressed}
      onClick={onClick}
      className={cx('flex size-touch shrink-0 items-center justify-center rounded-input', pressed ? 'bg-primary-soft text-primary' : 'bg-surface text-ink', className)}
    >
      <Icon size={22} strokeWidth={2} aria-hidden fill={pressed ? 'currentColor' : 'none'} />
    </button>
  )
}
