import { useId } from 'react'
import { cx } from '@/lib/cx'

interface Props extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'id'> {
  label: string
  error?: string | null
  onChange: (value: string) => void
}

export function TextField({ label, error, onChange, ...input }: Props) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-semibold">{label}</label>
      <input
        {...input}
        id={id}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cx('h-button w-full rounded-input border-[1.5px] border-line-strong bg-surface px-4', input.dir === 'ltr' ? 'text-end' : 'text-start')}
      />
      {error && <p id={`${id}-error`} role="alert" className="type-small text-notice">{error}</p>}
    </div>
  )
}
