import { cx } from '@/lib/cx'

export function ProgressSegments({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex flex-1 items-center gap-3" role="progressbar" aria-label="התקדמות" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step} aria-valuetext={`שלב ${step} מתוך ${total}`}>
      <div className="flex flex-1 gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cx('h-2 flex-1 rounded-pill', i < step ? 'bg-primary' : 'bg-track')} />
        ))}
      </div>
      <bdi className="type-small text-muted">{step}/{total}</bdi>
    </div>
  )
}
