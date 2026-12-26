import { Bookmark, CircleCheck, ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { BackButton, Loading, Screen } from '@/components/layout/Screen'
import { Bidi, Button, IconButton, LoadFailed, StepList, ToolIcon } from '@/components/ui'
import { api } from '@/lib/api'
import { useBack, useFeedback, useLoad, useSaved } from '@/lib/hooks'
import { difficultyLabel, hebrewLabel } from '@/lib/options'
import { useMe } from '@/lib/session'

/** Ticked steps are a personal note, kept on this device. */
function useSteps(key: string) {
  const [done, setDone] = useState<number[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(v) ? v.filter(Number.isInteger) : []
    } catch {
      return []
    }
  })
  function toggle(i: number) {
    const next = done.includes(i) ? done.filter((x) => x !== i) : [...done, i]
    setDone(next)
    localStorage.setItem(key, JSON.stringify(next))
  }
  return [done, toggle] as const
}

export function ToolGuide({ slug }: { slug: string }) {
  const { t, user } = useMe()
  const back = useBack()
  const { data, failed, reload } = useLoad(api.getTools)
  const { saved, toggle } = useSaved()
  const feedback = useFeedback()
  const [done, tick] = useSteps(`dulty:steps:${user.id}:${slug}`)

  const tool = data?.find((x) => x.slug === slug)
  if (!tool) {
    return (
      <Screen title="מדריך" header={<BackButton onClick={back} />}>
        {failed ? <LoadFailed onRetry={reload} /> : !data ? <Loading /> : <p className="py-8 text-center text-ink-2">הכלי הזה כבר לא ברשימה שלנו.</p>}
      </Screen>
    )
  }
  const tried = feedback.valueOf(slug) === 'tried'
  const steps = tool.guide_steps
  return (
    <Screen
      title={tool.name}
      header={
        <>
          <BackButton onClick={back} />
          <span className="type-small flex-1 text-ink-2">מדריך · {steps.length} צעדים · {tool.guide_minutes} דקות</span>
          <IconButton icon={Bookmark} label={saved.includes(slug) ? 'הסרה מהכלים שלי' : 'שמירה לכלים שלי'} pressed={saved.includes(slug)} onClick={() => toggle(slug)} />
        </>
      }
      footer={
        <>
          <Button href={tool.url} trailingIcon={ExternalLink}>{t('פתח את', 'פתחי את', 'פתחו את')} <bdi>{tool.name}</bdi></Button>
          {tried ? (
            <button type="button" onClick={() => feedback.set(slug, null)} className="flex min-h-button-sm items-center justify-center gap-2 font-semibold text-success">
              <CircleCheck size={20} strokeWidth={2} aria-hidden />סימנו שניסית. לחיצה מבטלת.
            </button>
          ) : (
            <Button variant="ghost" onClick={() => feedback.set(slug, 'tried')}>ניסיתי, זה עבד</Button>
          )}
        </>
      }
    >
      <div className="flex items-center gap-4">
        <ToolIcon name={tool.name} size="lg" />
        <div>
          <h1 className="type-h1"><bdi>{tool.name}</bdi></h1>
          <p className="text-ink-2"><Bidi>{tool.category}</Bidi></p>
        </div>
      </div>
      <p><Bidi>{tool.description}</Bidi></p>
      <dl className="grid grid-cols-3 gap-2">
        {[['מחיר', tool.price], ['קושי', difficultyLabel(tool.difficulty)], ['עברית', hebrewLabel(tool.hebrew_support)]].map(([label, value]) => (
          <div key={label} className="type-small rounded-input border border-line bg-surface p-3">
            <dt className="text-muted">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex items-center justify-between gap-2">
        <h2 className="type-h2">איך עושים את זה</h2>
        <span role="status" className="type-small font-semibold! text-success">{done.filter((i) => i < steps.length).length} מתוך {steps.length} בוצעו</span>
      </div>
      <StepList steps={steps} done={done} onToggle={tick} />
    </Screen>
  )
}
