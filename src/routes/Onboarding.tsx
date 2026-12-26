import type { Address, Interest, Role } from '@shared/types.ts'
import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { BackButton, Screen } from '@/components/layout/Screen'
import { Button, Chip, ChipGroup, ChoiceRow, Notice, ProgressSegments, TextField } from '@/components/ui'
import { api } from '@/lib/api'
import { INTERESTS, KNOWN_TOOLS, roleLabel, ROLES } from '@/lib/options'
import { useMe } from '@/lib/session'
import { makeT } from '@/lib/t'

const STEPS = 4
const MAX_GOALS = 3
const ADDRESSES: [Address, string][] = [['m', 'אתה'], ['f', 'את'], ['n', 'אתם']]

export function Onboarding() {
  const { profile, updateProfile } = useMe()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const edit = params.has('edit')

  const [name, setName] = useState(profile.name)
  const [address, setAddress] = useState(profile.address)
  const [role, setRole] = useState<Role | null>(profile.role)
  const [tools, setTools] = useState(profile.current_tools)
  const [noTools, setNoTools] = useState(false)
  const [goals, setGoals] = useState<Interest[]>(profile.interests)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const t = makeT(address)

  // The step lives in the address, so the phone's own back button moves one question back.
  const wanted = Math.min(Math.max(Number(params.get('step')) || 1, 1), STEPS)
  const step = name.trim() ? wanted : 1

  function goTo(next: number) {
    setParams({ ...(edit && { edit: '1' }), step: String(next) })
  }
  async function finish(finalGoals: Interest[]) {
    setBusy(true)
    setFailed(false)
    try {
      await updateProfile({ name: name.trim(), address, role, current_tools: tools, interests: finalGoals })
      navigate(edit ? '/account' : '/onboarding/channel', { replace: edit })
    } catch (e) {
      console.error(e)
      setFailed(true)
      setBusy(false)
    }
  }
  const next = () => (step < STEPS ? goTo(step + 1) : void finish(goals))
  function skip() {
    if (step === 2) setRole(null)
    if (step === 3) {
      setTools([])
      setNoTools(false)
    }
    if (step === 4) {
      setGoals([])
      void finish([])
    } else goTo(step + 1)
  }
  function back() {
    if (step > 1) goTo(step - 1)
    else if (edit) navigate('/account')
    else void api.signOut()
  }
  const toggle = <V,>(list: V[], v: V) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

  const answered = [name.trim() !== '', role !== null, tools.length > 0 || noTools, goals.length > 0][step - 1]
  const [title, sub] = [
    ['נעים להכיר. איך לקרוא לך?', 'כדי שאפנה אליך בשם ובלשון הנכונה.'],
    [t('במה אתה עוסק?', 'במה את עוסקת?', 'במה אתם עוסקים?'), 'ככה אמליץ על כלים שמתאימים ליום שלך.'],
    [t('באילו כלים כבר יצא לך להשתמש?', 'באילו כלים כבר יצא לך להשתמש?', 'באילו כלים כבר יצא לכם להשתמש?'), 'אפשר לבחור כמה. לא אמליץ על מה שכבר מוכר לך.'],
    [t('מה הכי היית רוצה לעשות עם AI?', 'מה הכי היית רוצה לעשות עם AI?', 'מה הכי הייתם רוצים לעשות עם AI?'), 'עד 3. זה יקבע את כפתורי הפתיחה ואת העדכון השבועי.'],
  ][step - 1]

  return (
    <Screen
      title="היכרות"
      header={<><BackButton onClick={back} /><ProgressSegments step={step} total={STEPS} /></>}
      footer={
        <>
          {failed && <Notice>השמירה לא הצליחה. התשובות עדיין כאן, אפשר לנסות שוב.</Notice>}
          <Button disabled={!answered} busy={busy} onClick={next}>{edit && step === STEPS ? 'שמירה' : 'המשך'}</Button>
          {step > 1 && <Button variant="ghost" onClick={skip} disabled={busy}>{t('דלג', 'דלגי', 'דלגו')}</Button>}
          {step === 1 && <p className="type-small text-center text-muted">אפשר לשנות הכול אחר כך בחשבון.</p>}
        </>
      }
    >
      <div aria-live="polite" className="flex flex-col gap-2">
        <h1 className="type-h1">{title}</h1>
        <p className="text-ink-2">{sub}</p>
      </div>

      {step === 1 && (
        <>
          <TextField label="שם פרטי" value={name} onChange={setName} maxLength={60} autoComplete="given-name" placeholder="למשל: מיכל" />
          <ChipGroup legend="איך לפנות אליך?">
            {ADDRESSES.map(([key, label]) => <Chip key={key} name="address" label={label} shape="tile" checked={address === key} onChange={() => setAddress(key)} />)}
          </ChipGroup>
        </>
      )}
      {step === 2 && (
        <div role="radiogroup" aria-label={title} className="flex flex-col gap-2">
          {ROLES.map((r) => <ChoiceRow key={r} type="radio" name="role" label={roleLabel(r, t)} checked={role === r} onChange={() => setRole(r)} />)}
        </div>
      )}
      {step === 3 && (
        <div role="group" aria-label={title} className="flex flex-col gap-2">
          {KNOWN_TOOLS.map(({ slug, name: label }) => (
            <ChoiceRow key={slug} type="checkbox" name="tools" label={label} checked={tools.includes(slug)} onChange={() => { setTools(toggle(tools, slug)); setNoTools(false) }} />
          ))}
          <ChoiceRow type="checkbox" name="tools" label="עוד לא באמת" checked={noTools} onChange={() => { setNoTools(!noTools); setTools([]) }} />
        </div>
      )}
      {step === 4 && (
        <div role="group" aria-label={title} className="flex flex-col gap-2">
          {INTERESTS.map(({ key, goal }) => (
            <ChoiceRow key={key} type="checkbox" name="goals" label={goal} checked={goals.includes(key)} disabled={goals.length >= MAX_GOALS && !goals.includes(key)} onChange={() => setGoals(toggle(goals, key))} />
          ))}
        </div>
      )}
    </Screen>
  )
}
