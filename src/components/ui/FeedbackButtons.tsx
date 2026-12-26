import { Bookmark } from 'lucide-react'
import { cx } from '@/lib/cx'
import type { T } from '@/lib/t'
import { IconButton } from './IconButton'

interface Props {
  helpful: boolean | null
  saved: boolean
  t: T
  onRate: (helpful: boolean) => void
  onSave?: () => void
}

export function FeedbackButtons({ helpful, saved, t, onRate, onSave }: Props) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="type-small text-ink-2">עזר לך?</span>
        {([[true, 'כן, תודה'], [false, 'לא בדיוק']] as const).map(([value, label]) => (
          <button
            key={label}
            type="button"
            aria-pressed={helpful === value}
            onClick={() => onRate(value)}
            className={cx('type-small min-h-touch rounded-pill border-2 px-3 font-medium!', helpful === value ? 'border-primary bg-primary-soft' : 'border-line bg-surface')}
          >
            {label}
          </button>
        ))}
        {onSave && (
          <IconButton icon={Bookmark} label={saved ? 'הסרה מהכלים שלי' : 'שמירה לכלים שלי'} pressed={saved} onClick={onSave} className="ms-auto border border-line" />
        )}
      </div>
      {helpful === false && (
        <p className="type-small text-ink-2">{t('ספר לי מה חסר, ואחפש משהו אחר.', 'ספרי לי מה חסר, ואחפש משהו אחר.', 'ספרו לי מה חסר, ואחפש משהו אחר.')}</p>
      )}
    </div>
  )
}
