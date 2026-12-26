import { Loading, Screen } from '@/components/layout/Screen'
import { Bidi, Button, LoadFailed } from '@/components/ui'
import type { FeedbackValue } from '@/lib/api'
import { cx } from '@/lib/cx'
import { useFeedback, useLoad } from '@/lib/hooks'
import { difficultyLabel, shortDate } from '@/lib/options'
import { useMe } from '@/lib/session'
import { loadWeekly } from '@/lib/weekly'

const CHOICES: { value: FeedbackValue; label: string; on: string }[] = [
  { value: 'tried', label: 'ניסיתי', on: 'border-success bg-success-soft text-success' },
  { value: 'not_relevant', label: 'לא בשבילי', on: 'border-ink-2 bg-bg text-ink-2' },
]

export function News() {
  const { profile, t } = useMe()
  const { data, failed, reload } = useLoad(() => loadWeekly(profile))
  const feedback = useFeedback()

  return (
    <Screen title="מה חדש" tabs className="pt-[max(24px,env(safe-area-inset-top))]">
      <div>
        <p className="type-small text-ink-2">העדכון של השבוע{data && ` · ${shortDate(data.weekStart)}`}</p>
        <h1 className="type-h1">{data ? data.tools.length : 3} כלים שמתאימים לך</h1>
        <p className="text-ink-2">אין צורך לנסות הכול. {t('בחר אחד שמסקרן.', 'בחרי אחד שמסקרן.', 'בחרו אחד שמסקרן.')}</p>
      </div>
      {failed ? <LoadFailed onRetry={reload} /> : !data && <Loading />}
      {data?.tools.map((tool, i) => (
        <article key={tool.slug} className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
          <div>
            <h2 className="type-h2"><bdi>{tool.name}</bdi></h2>
            <p className="type-small text-muted">{tool.price} · {difficultyLabel(tool.difficulty)}</p>
          </div>
          <p><Bidi>{tool.description}</Bidi></p>
          {/* One primary button per screen: the best match. */}
          <Button to={`/tools/${tool.slug}`} variant={i === 0 ? 'primary' : 'secondary'}>{t('תראה לי איך', 'תראי לי איך', 'תראו לי איך')}</Button>
          <div className="flex gap-2">
            {CHOICES.map(({ value, label, on }) => {
              const active = feedback.valueOf(tool.slug) === value
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => feedback.set(tool.slug, active ? null : value)}
                  className={cx('type-small min-h-touch flex-1 rounded-input border-2 font-semibold!', active ? on : 'border-line text-ink')}
                >
                  {label}
                </button>
              )
            })}
          </div>
        </article>
      ))}
      {data && <p className="type-small text-center text-muted">הבחירות שלך משפרות את העדכון הבא.</p>}
    </Screen>
  )
}
