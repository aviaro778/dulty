import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BackButton, Screen } from '@/components/layout/Screen'
import { Button, Chip, ChipGroup, ChoiceRow, Notice, TextField } from '@/components/ui'
import type { Channel as ChannelKey } from '@/lib/api'
import { displayPhone, normalizeEmail, normalizePhone } from '@/lib/contact'
import { SLOTS } from '@/lib/options'
import { useMe } from '@/lib/session'

export function Channel() {
  const { profile, user, updateProfile } = useMe()
  const navigate = useNavigate()
  const edit = useSearchParams()[0].has('edit')

  const [channel, setChannel] = useState<ChannelKey>(profile.update_channel)
  const [slot, setSlot] = useState(profile.update_slot)
  const stored = (kind: ChannelKey) => (profile.update_channel === kind ? profile.update_contact : null)
  // Each channel keeps its own text, so switching back and forth loses nothing.
  const [contacts, setContacts] = useState<Record<ChannelKey, string>>({
    whatsapp: displayPhone(stored('whatsapp') ?? user.phone ?? ''),
    email: stored('email') ?? user.email ?? '',
  })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const wa = channel === 'whatsapp'

  async function save() {
    const contact = wa ? normalizePhone(contacts.whatsapp) : normalizeEmail(contacts.email)
    if (!contact) return setError(wa ? 'המספר לא נראה שלם. למשל: 050-1234567' : 'הכתובת לא נראית שלמה. למשל: name@example.com')
    setBusy(true)
    setFailed(false)
    try {
      await updateProfile({ update_channel: channel, update_contact: contact, update_slot: slot, onboarded_at: profile.onboarded_at ?? new Date().toISOString() })
      navigate(edit ? '/account' : '/', { replace: true })
    } catch (e) {
      console.error(e)
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); void save() }}>
      <Screen
        title="עדכון שבועי"
        header={<><BackButton onClick={() => navigate(edit ? '/account' : '/onboarding?step=4')} />{!edit && <span className="type-small text-muted">שלב אחרון</span>}</>}
        footer={
          <>
            {failed && <Notice>השמירה לא הצליחה. אפשר לנסות שוב.</Notice>}
            <Button type="submit" busy={busy}>{edit ? 'שמירה' : 'סיימנו, יאללה'}</Button>
            <p className="type-small text-center text-muted">אפשר לבטל או להחליף ערוץ בכל רגע.</p>
          </>
        }
      >
        <div className="flex flex-col gap-2">
          <h1 className="type-h1">איפה נוח לך לקבל את העדכון השבועי?</h1>
          <p className="text-ink-2">פעם בשבוע, 3 כלים שמתאימים לך. בלי הצפה.</p>
        </div>
        <div role="radiogroup" aria-label="ערוץ" className="flex flex-col gap-2">
          <ChoiceRow type="radio" name="channel" label="WhatsApp" sub="הודעה קצרה עם קישור לכל כלי" checked={wa} onChange={() => { setChannel('whatsapp'); setError(null) }} />
          <ChoiceRow type="radio" name="channel" label="מייל" sub="תקציר מסודר, נוח לקרוא במחשב" checked={!wa} onChange={() => { setChannel('email'); setError(null) }} />
        </div>
        <TextField
          key={channel}
          label={wa ? 'מספר וואטסאפ' : 'כתובת מייל'}
          value={contacts[channel]}
          onChange={(v) => { setContacts({ ...contacts, [channel]: v }); setError(null) }}
          error={error}
          dir="ltr"
          type={wa ? 'tel' : 'email'}
          autoComplete={wa ? 'tel' : 'email'}
          placeholder={wa ? '050-0000000' : 'name@example.com'}
        />
        <ChipGroup legend="מתי?">
          {SLOTS.map(({ key, label }) => <Chip key={key} name="slot" label={label} checked={slot === key} onChange={() => setSlot(key)} />)}
        </ChipGroup>
      </Screen>
    </form>
  )
}
