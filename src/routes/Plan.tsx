import { BackButton, Screen } from '@/components/layout/Screen'
import { useBack } from '@/lib/hooks'
import { PLANS, shortDate } from '@/lib/options'
import { useMe } from '@/lib/session'

/** Reads the plan only. Changing it waits for a payment provider. */
export function Plan() {
  const { profile } = useMe()
  const back = useBack('/account')
  const trial = profile.plan === 'trial'
  return (
    <Screen title="מנוי ותשלום" tabs header={<><BackButton onClick={back} /><h1 className="type-h2">מנוי ותשלום</h1></>}>
      <section className="flex flex-col gap-2 rounded-card border border-line bg-surface p-4 shadow-card">
        <h2 className="type-h2">{PLANS[profile.plan]}</h2>
        <p className="text-ink-2">{profile.monthly_credits} יצירות{trial ? ' לניסיון' : ' בכל חודש'}</p>
        <p className="text-ink-2">{trial ? `הניסיון מסתיים ב-${shortDate(profile.renews_at)}` : `מתחדש ב-${shortDate(profile.renews_at)}`}</p>
      </section>
      {trial && <p className="text-ink-2">אחרי הניסיון: {PLANS.basic}, כולל 40 יצירות. לא נחייב בלי אישור שלך.</p>}
      <p className="type-small text-muted">ניהול התשלום ייפתח כאן בקרוב.</p>
    </Screen>
  )
}
