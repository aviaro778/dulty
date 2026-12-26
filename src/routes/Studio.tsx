import { IMAGES_PER_REQUEST, MAX_DESCRIPTION, type StyleId, STYLES, type TemplateId, TEMPLATES } from '@shared/types.ts'
import { Download, MessageCircle, Palette, RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { BackButton, Screen } from '@/components/layout/Screen'
import { Bidi, Button, Chip, ChipGroup, CostSheet, CreditPill, Notice } from '@/components/ui'
import { api, ApiError, type ApiErrorCode, type Generation, type ImageRequest } from '@/lib/api'
import { cx } from '@/lib/cx'
import { useBack } from '@/lib/hooks'
import { useMe } from '@/lib/session'
import { ImageViewer, useImageActions } from './ImageViewer'

const keys = <K extends string>(o: Record<K, unknown>) => Object.keys(o) as K[]

export function Studio() {
  const { balance, refreshBalance, t } = useMe()
  const back = useBack()
  const start = useLocation().state as { template?: TemplateId; description?: string } | null
  const [template, setTemplate] = useState<TemplateId>(start?.template ?? 'invitation')
  const [style, setStyle] = useState<StyleId>('festive')
  const [description, setDescription] = useState(start?.description ?? '')
  const [result, setResult] = useState<Generation | null>(null)
  /** Waiting for a yes in the cost sheet. */
  const [asking, setAsking] = useState<Omit<ImageRequest, 'id'> | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<ApiErrorCode | null>(null)

  async function create(request: Omit<ImageRequest, 'id'>) {
    setAsking(null)
    setError(null)
    setBusy(true)
    try {
      setResult(await api.createImages({ ...request, id: crypto.randomUUID() }))
    } catch (e) {
      console.error(e)
      setError(e instanceof ApiError ? e.code : 'server_error')
    } finally {
      setBusy(false)
      void refreshBalance()
    }
  }

  const header = (
    <>
      <BackButton onClick={result && !busy ? () => setResult(null) : back} />
      <h1 className="type-h2 flex-1">סטודיו תמונות</h1>
      <CreditPill balance={balance} />
    </>
  )
  const sheet = asking && <CostSheet cost={IMAGES_PER_REQUEST} balance={balance} t={t} onConfirm={() => create(asking)} onClose={() => setAsking(null)} />
  const notice = error && <Notice>{errorText(error)}</Notice>

  if (busy) {
    return (
      <Screen title="סטודיו" header={header} tabs>
        <p role="status" className="type-body-l">מכינים 4 תמונות. זה לוקח בערך חצי דקה.</p>
        <div aria-hidden className="grid grid-cols-2 gap-2">
          {Array.from({ length: IMAGES_PER_REQUEST }, (_, i) => <div key={i} className="aspect-square animate-breathe rounded-card bg-track" />)}
        </div>
      </Screen>
    )
  }
  if (result) {
    return (
      <Screen title="התמונות שלך" header={header} tabs>
        {notice}
        <Results key={result.id} result={result} onRestyle={() => setResult(null)}
          onMore={() => setAsking({ template: result.template, style: result.style, description: result.description, based_on: result.id })} />
        {sheet}
      </Screen>
    )
  }
  return (
    <Screen
      title="סטודיו"
      header={header}
      tabs
      footer={
        <Button disabled={!description.trim()} onClick={() => setAsking({ template, style, description: description.trim() })}>
          {t('צור 4 תמונות', 'צרי 4 תמונות', 'צרו 4 תמונות')}
        </Button>
      }
    >
      {notice}
      <ChipGroup legend="מה ניצור?" className="grid grid-cols-3 gap-2">
        {keys(TEMPLATES).map((k) => <Chip key={k} name="template" shape="tile" label={TEMPLATES[k].label} checked={template === k} onChange={() => setTemplate(k)} />)}
      </ChipGroup>
      <label className="flex flex-col gap-2">
        <span className="font-semibold">{t('ספר במילים שלך', 'ספרי במילים שלך', 'ספרו במילים שלכם')}</span>
        <textarea
          rows={4}
          dir="auto"
          maxLength={MAX_DESCRIPTION}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="למשל: הזמנה ליום הולדת 50 לאבא, חגיגית, בכחול וזהב"
          className="resize-none rounded-input border-[1.5px] border-line-strong bg-surface p-4 text-start placeholder-shown:[direction:rtl]"
        />
      </label>
      <ChipGroup legend="סגנון">
        {keys(STYLES).map((k) => <Chip key={k} name="style" label={STYLES[k].label} checked={style === k} onChange={() => setStyle(k)} />)}
      </ChipGroup>
      <p className="type-small text-center text-muted">כל תמונה היא יצירה אחת. אם משהו נכשל, היצירה חוזרת.</p>
      {sheet}
    </Screen>
  )
}

function errorText(code: ApiErrorCode) {
  switch (code) {
    case 'insufficient':
      return 'אין מספיק יצירות כרגע. אפשר להוסיף בחשבון.'
    case 'refused':
      return 'את זה אי אפשר ליצור כאן. היצירות חזרו אליך, ואפשר לנסות תיאור אחר.'
    case 'offline':
      return 'החיבור נקטע באמצע. אם התמונות הספיקו להיווצר, הן בגלריה. אם לא, היצירות יחזרו אליך.'
    case 'failed':
      return 'משהו השתבש. היצירה חזרה אליך.'
    default:
      return 'משהו השתבש. אם נוצלו יצירות, הן יחזרו אליך.'
  }
}

function Results({ result, onMore, onRestyle }: { result: Generation; onMore: () => void; onRestyle: () => void }) {
  const { t } = useMe()
  const [selected, setSelected] = useState(0)
  const [open, setOpen] = useState(false)
  const actions = useImageActions(result.description)
  const url = result.images[selected]
  const alt = (i: number) => `${result.description}, אפשרות ${i + 1}`
  return (
    <>
      <p>
        {result.images.length === 1 ? 'הנה התמונה.' : `הנה ${result.images.length} אפשרויות.`} {t('לחץ על תמונה כדי לבחור ולהגדיל.', 'לחצי על תמונה כדי לבחור ולהגדיל.', 'לחצו על תמונה כדי לבחור ולהגדיל.')}
      </p>
      {result.refunded > 0 && <Notice>{result.refunded === 1 ? 'תמונה אחת לא הצליחה. היצירה חזרה אליך.' : `${result.refunded} תמונות לא הצליחו. היצירות חזרו אליך.`}</Notice>}
      <div className="grid grid-cols-2 gap-2">
        {result.images.map((src, i) => (
          <button
            key={src}
            type="button"
            aria-pressed={selected === i}
            onClick={() => { setSelected(i); setOpen(true) }}
            className={cx('aspect-square overflow-hidden rounded-card border-2', selected === i ? 'border-primary' : 'border-line')}
          >
            <img src={src} alt={alt(i)} className="size-full object-cover" />
          </button>
        ))}
      </div>
      {actions.failed && <Notice>ההורדה לא הצליחה. אפשר לנסות שוב.</Notice>}
      <div className="grid grid-cols-2 gap-2">
        <Button className="col-span-2" icon={MessageCircle} onClick={() => actions.share(url)}>שליחה בוואטסאפ</Button>
        <Button className="col-span-2" variant="secondary" icon={Download} onClick={() => actions.download(url)}>הורדה</Button>
        <Button variant="secondary" icon={RefreshCw} onClick={onMore}>עוד כמו זה</Button>
        <Button variant="secondary" icon={Palette} onClick={onRestyle}>שינוי סגנון</Button>
      </div>
      {result.tip && (
        <section className="rounded-card border border-line bg-surface p-4">
          <h2 className="font-semibold text-success">טיפ לפעם הבאה</h2>
          <p className="text-ink-2"><Bidi>{`ביקשנו: "${result.tip}" ככה אפשר לבקש גם בכלים אחרים.`}</Bidi></p>
        </section>
      )}
      {open && <ImageViewer url={url} alt={alt(selected)} onClose={() => setOpen(false)} />}
    </>
  )
}
