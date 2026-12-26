import { Bookmark, ChevronLeft, CreditCard, Image, LogOut, type LucideIcon, MessageSquare, Trash2, UserCog } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Screen } from '@/components/layout/Screen'
import { Bidi, Button, Notice, Sheet } from '@/components/ui'
import { api } from '@/lib/api'
import { useLoad, useSaved } from '@/lib/hooks'
import { PACK, PLANS, shortDate, SLOTS } from '@/lib/options'
import { useMe } from '@/lib/session'

export function Account() {
  const { profile, balance, refreshBalance } = useMe()
  const { saved, loaded } = useSaved()
  const gallery = useLoad(api.getGallery)
  const [sheet, setSheet] = useState<'pack' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<'added' | 'closed' | 'failed' | null>(null)
  const total = Math.max(profile.monthly_credits, balance)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setResult(null)
    try {
      await action()
    } catch (e) {
      console.error(e)
      setResult('failed')
    } finally {
      setBusy(false)
      setSheet(null)
    }
  }
  const buy = () => run(async () => {
    const added = await api.addPack()
    setResult(added ? 'added' : 'closed')
    await refreshBalance()
  })

  return (
    <Screen title="החשבון שלי" tabs className="pt-[max(24px,env(safe-area-inset-top))]">
      <div className="flex items-center gap-4">
        <span aria-hidden className="type-h1 flex size-15 items-center justify-center rounded-pill bg-primary-soft text-primary-pressed">{profile.name[0]}</span>
        <div className="min-w-0">
          <h1 className="type-h1 truncate">{profile.name}</h1>
          <p className="type-small text-ink-2">{PLANS[profile.plan]}</p>
        </div>
      </div>

      {result === 'added' && <p role="status" className="rounded-button bg-success-soft p-4 text-success">נוספו {PACK.credits} יצירות לחשבון.</p>}
      {result === 'closed' && <Notice>הרכישה עוד לא נפתחה. לא חויבת.</Notice>}
      {result === 'failed' && <Notice>משהו השתבש. לא השתנה כלום, ואפשר לנסות שוב.</Notice>}

      <section className="flex flex-col gap-3 rounded-card border border-line bg-surface p-4 shadow-card">
        <div className="flex items-baseline justify-between">
          <h2 className="font-semibold">יצירות החודש</h2>
          <span className="type-small text-muted">{profile.plan === 'trial' ? 'הניסיון עד' : 'מתחדש ב-'}{profile.plan === 'trial' && ' '}{shortDate(profile.renews_at)}</span>
        </div>
        <p className="flex items-baseline gap-2"><span className="type-display">{balance}</span><span className="text-ink-2">מתוך {total} נשארו</span></p>
        <div aria-hidden className="h-3 overflow-hidden rounded-pill bg-primary-soft">
          <div className="h-full rounded-pill bg-primary" style={{ width: `${total ? (balance / total) * 100 : 0}%` }} />
        </div>
        <Button onClick={() => setSheet('pack')}>הוספת {PACK.credits} יצירות · {PACK.price}</Button>
      </section>

      <nav aria-label="החשבון שלי" className="overflow-hidden rounded-card border border-line bg-surface">
        <Row to="/account/tools" icon={Bookmark} label="הכלים שלי" value={loaded ? String(saved.length) : ''} />
        <Row to="/account/gallery" icon={Image} label="הגלריה שלי" value={gallery.data ? String(gallery.data.reduce((n, g) => n + g.images.length, 0)) : ''} />
        <Row to="/onboarding/channel?edit=1" icon={MessageSquare} label="עדכון שבועי" value={`${profile.update_channel === 'whatsapp' ? 'WhatsApp' : 'מייל'} · ${SLOTS.find((s) => s.key === profile.update_slot)?.day}`} />
        <Row to="/onboarding?edit=1" icon={UserCog} label="תחומי עניין ופנייה" value="עריכה" />
        <Row to="/account/plan" icon={CreditCard} label="מנוי ותשלום" value="ניהול" />
      </nav>

      <p className="type-small text-muted">אנחנו שומרים רק את מה שצריך כדי להמליץ לך טוב יותר. אפשר למחוק הכול בכל רגע.</p>
      <div className="flex gap-2">
        <Button variant="ghost" icon={LogOut} onClick={() => run(api.signOut)}>יציאה</Button>
        <Button variant="ghost" icon={Trash2} onClick={() => setSheet('delete')} className="whitespace-nowrap">מחיקת חשבון</Button>
      </div>

      {sheet === 'pack' && (
        <Sheet title={`הוספת ${PACK.credits} יצירות`} onClose={() => setSheet(null)}>
          <p className="text-ink-2">תשלום חד-פעמי של {PACK.price}. {api.demo && 'במצב הדגמה אין חיוב.'}</p>
          <div className="flex flex-col gap-2">
            <Button busy={busy} onClick={buy}>כן, להוסיף</Button>
            <Button variant="ghost" onClick={() => setSheet(null)}>לא עכשיו</Button>
          </div>
        </Sheet>
      )}
      {sheet === 'delete' && (
        <Sheet title="למחוק את החשבון?" onClose={() => setSheet(null)}>
          <p className="text-ink-2">השיחות, התמונות, הכלים השמורים והיצירות שנשארו יימחקו. אי אפשר לשחזר אותם.</p>
          <div className="flex flex-col gap-2">
            <Button onClick={() => setSheet(null)}>להשאיר את החשבון</Button>
            <Button variant="secondary" busy={busy} onClick={() => run(api.deleteAccount)}>כן, למחוק הכול</Button>
          </div>
        </Sheet>
      )}
    </Screen>
  )
}

function Row({ to, icon: Icon, label, value }: { to: string; icon: LucideIcon; label: string; value: string }) {
  return (
    <Link to={to} className="flex min-h-15 items-center gap-3 border-b border-line px-4 last:border-b-0 focus-visible:shadow-[inset_var(--dl-focus-ring)]">
      <Icon size={22} strokeWidth={2} aria-hidden className="shrink-0 text-primary" />
      <span className="flex-1">{label}</span>
      <span className="type-small text-muted"><Bidi>{value}</Bidi></span>
      <ChevronLeft size={20} strokeWidth={2} aria-hidden className="shrink-0 text-muted" />
    </Link>
  )
}
