import { IMAGES_PER_REQUEST } from '@shared/types.ts'
import { Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cx } from '@/lib/cx'

export function CreditPill({ balance }: { balance: number }) {
  const low = balance < IMAGES_PER_REQUEST
  return (
    <Link
      to="/account"
      className={cx(
        'type-caption flex min-h-touch shrink-0 items-center gap-2 rounded-pill border px-4 whitespace-nowrap',
        low ? 'border-notice-soft bg-notice-soft text-notice' : 'border-line bg-surface text-ink',
      )}
    >
      <Sparkles size={18} strokeWidth={2} aria-hidden className={low ? undefined : 'text-primary'} />
      {balance === 1 ? 'יצירה אחת' : `${balance} יצירות`}
    </Link>
  )
}
