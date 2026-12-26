import { Smartphone } from 'lucide-react'
import { useState } from 'react'
import { Logo } from '@/components/layout/Logo'
import { BackButton, Screen } from '@/components/layout/Screen'
import { Bidi, Button, Notice, Tag, TextField } from '@/components/ui'
import { api, ApiError } from '@/lib/api'
import { displayPhone, normalizePhone } from '@/lib/contact'

export function Welcome() {
  const [byPhone, setByPhone] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  if (byPhone) return <PhoneSignIn onBack={() => setByPhone(false)} />

  async function google() {
    setBusy(true)
    setFailed(false)
    try {
      await api.signInWithGoogle()
    } catch (e) {
      console.error(e)
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <Screen
      title="ברוכים הבאים"
      header={<><Logo />{api.demo && <span className="ms-auto"><Tag tone="quiet">מצב הדגמה</Tag></span>}</>}
      footer={
        <>
          {failed && <Notice>ההתחברות לא הצליחה. אפשר לנסות שוב, או להמשיך עם טלפון.</Notice>}
          <Button onClick={google} busy={busy}>המשך עם <bdi>Google</bdi></Button>
          <Button variant="secondary" icon={Smartphone} onClick={() => setByPhone(true)}>המשך עם מספר טלפון</Button>
          <p className="type-small pt-1 text-center text-muted">בלי סיסמה. 7 ימים ראשונים בחינם.</p>
        </>
      }
    >
      <div className="my-auto flex flex-col gap-6">
        <div aria-label="שיחה לדוגמה" role="img" className="flex flex-col gap-3 rounded-card border border-line bg-surface p-5 shadow-card">
          <p className="max-w-[85%] self-start rounded-card rounded-es-[6px] bg-primary-soft px-4 py-3">אני רוצה להכין הזמנה ליום הולדת 50</p>
          <p className="max-w-[85%] self-end rounded-card rounded-ee-[6px] border border-line bg-bg px-4 py-3"><Bidi>בכיף. אפשר ליצור אותה כאן, או שאראה לך איך ב-Canva.</Bidi></p>
        </div>
        <div className="flex flex-col gap-3">
          <h1 className="type-h1">כל עולם ה-<bdi>AI</bdi>, בשפה פשוטה</h1>
          <p className="type-body-l text-ink-2">ספרו מה אתם צריכים. נמצא יחד את הכלי הנכון, ונלמד אותו בדרך.</p>
        </div>
      </div>
    </Screen>
  )
}

function PhoneSignIn({ onBack }: { onBack: () => void }) {
  const [phone, setPhone] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (e) {
      console.error(e)
      const reason = e instanceof ApiError ? e.code : ''
      setError(
        reason === 'bad_code' ? 'הקוד לא תואם. אפשר לבדוק ולהקליד שוב, או לבקש קוד חדש.'
        : reason === 'too_many' ? 'היו כמה ניסיונות ברצף. אפשר לנסות שוב בעוד דקה.'
        : 'משהו השתבש. אפשר לנסות שוב בעוד רגע.',
      )
    } finally {
      setBusy(false)
    }
  }
  function send() {
    const e164 = normalizePhone(phone)
    if (!e164) return setError('המספר לא נראה שלם. למשל: 050-1234567')
    void run(async () => {
      await api.sendCode(e164)
      setSentTo(e164)
      setCode('')
    })
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (sentTo) void run(() => api.verifyCode(sentTo, code.trim()))
        else send()
      }}
    >
      <Screen
        title="כניסה עם טלפון"
        header={<BackButton onClick={() => (sentTo ? setSentTo(null) : onBack())} />}
        footer={
          <>
            <Button type="submit" busy={busy} disabled={sentTo ? code.trim().length !== 6 : !phone.trim()}>{sentTo ? 'כניסה' : 'שליחת קוד'}</Button>
            {sentTo && <Button variant="ghost" onClick={send} disabled={busy}>לשלוח קוד חדש</Button>}
          </>
        }
      >
        {sentTo ? (
          <>
            <h1 className="type-h1">מה הקוד שקיבלתם?</h1>
            <p className="text-ink-2">שלחנו הודעה עם 6 ספרות למספר <bdi dir="ltr" className="whitespace-nowrap">{displayPhone(sentTo)}</bdi>.</p>
            {api.demo && <p className="type-small text-muted">במצב הדגמה לא נשלחת הודעה. כל 6 ספרות יתאימו.</p>}
            <TextField key="code" label="קוד" value={code} onChange={(v) => setCode(v.replace(/\D/g, '').slice(0, 6))} error={error} dir="ltr" inputMode="numeric" autoComplete="one-time-code" autoFocus />
          </>
        ) : (
          <>
            <h1 className="type-h1">מה מספר הטלפון?</h1>
            <p className="text-ink-2">נשלח אליו קוד קצר. בלי סיסמה.</p>
            <TextField key="phone" label="מספר טלפון" value={phone} onChange={setPhone} error={error} dir="ltr" type="tel" autoComplete="tel" placeholder="050-0000000" autoFocus />
          </>
        )}
      </Screen>
    </form>
  )
}
