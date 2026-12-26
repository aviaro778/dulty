import { cx } from '@/lib/cx'

interface Props {
  name: string
  label: string
  checked: boolean
  onChange: () => void
  shape?: 'pill' | 'tile'
}

/** A small single choice: day, style, form of address, studio template. */
export function Chip({ name, label, checked, onChange, shape = 'pill' }: Props) {
  return (
    <label
      className={cx(
        'type-small flex min-h-button-sm flex-1 cursor-pointer items-center justify-center border-2 px-2 text-center font-semibold! has-focus-visible:shadow-[var(--dl-focus-ring)]',
        shape === 'pill' ? 'rounded-pill' : 'rounded-button',
        checked ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
      )}
    >
      <input type="radio" name={name} checked={checked} onChange={onChange} className="sr-only" />
      {label}
    </label>
  )
}

/** A labelled group of chips. */
export function ChipGroup({ legend, className, children }: { legend: string; className?: string; children: React.ReactNode }) {
  return (
    <fieldset>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className={className ?? 'flex gap-2'}>{children}</div>
    </fieldset>
  )
}
