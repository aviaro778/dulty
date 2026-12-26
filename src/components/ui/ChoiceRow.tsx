import { Check } from 'lucide-react'
import { cx } from '@/lib/cx'
import { Bidi } from './Bidi'

interface Props {
  type: 'radio' | 'checkbox'
  name: string
  label: string
  sub?: string
  checked: boolean
  disabled?: boolean
  onChange: () => void
}

/** One answer as a full-width row: a circle for a single choice, a square for several. */
export function ChoiceRow({ type, name, label, sub, checked, disabled, onChange }: Props) {
  return (
    <label
      className={cx(
        'flex min-h-button items-center gap-3 rounded-button border-2 px-4 py-3 has-focus-visible:shadow-[var(--dl-focus-ring)]',
        checked ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
        disabled ? 'text-muted' : 'cursor-pointer',
      )}
    >
      <input type={type} name={name} checked={checked} disabled={disabled} onChange={onChange} className="sr-only" />
      <span
        aria-hidden
        className={cx(
          'flex size-6 shrink-0 items-center justify-center border-2',
          type === 'radio' ? 'rounded-pill' : 'rounded-[8px]',
          checked ? 'border-primary bg-primary text-surface' : 'border-line-strong bg-surface',
        )}
      >
        {checked && (type === 'radio' ? <span className="size-2 rounded-pill bg-surface" /> : <Check size={16} strokeWidth={3} />)}
      </span>
      <span className="flex-1">
        <span className={cx('block', sub && 'font-semibold')}><Bidi>{label}</Bidi></span>
        {sub && <span className="type-small block text-ink-2">{sub}</span>}
      </span>
    </label>
  )
}
