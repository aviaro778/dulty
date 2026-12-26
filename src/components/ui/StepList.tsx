import { Check } from 'lucide-react'
import { cx } from '@/lib/cx'
import { Bidi } from './Bidi'

export function StepList({ steps, done, onToggle }: { steps: string[]; done: number[]; onToggle: (index: number) => void }) {
  return (
    <ol className="flex flex-col gap-2">
      {steps.map((step, i) => {
        const on = done.includes(i)
        return (
          <li key={i}>
            <label
              className={cx(
                'flex min-h-button cursor-pointer items-start gap-3 rounded-button border border-line p-3 has-focus-visible:shadow-[var(--dl-focus-ring)]',
                on ? 'bg-success-soft' : 'bg-surface',
              )}
            >
              <input type="checkbox" checked={on} onChange={() => onToggle(i)} className="sr-only" />
              <span
                aria-hidden
                className={cx('type-small flex size-8 shrink-0 items-center justify-center rounded-pill font-bold!', on ? 'bg-success text-surface' : 'bg-primary-soft text-primary-pressed')}
              >
                {on ? <Check size={18} strokeWidth={3} /> : i + 1}
              </span>
              <span className="flex-1 pt-0.5"><Bidi>{step}</Bidi></span>
            </label>
          </li>
        )
      })}
    </ol>
  )
}
