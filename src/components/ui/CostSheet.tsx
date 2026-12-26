import type { T } from '@/lib/t'
import { Button } from './Button'
import { Sheet } from './Sheet'

interface Props {
  cost: number
  balance: number
  t: T
  onConfirm: () => void
  onClose: () => void
}

/** Always shown before anything that uses creations. */
export function CostSheet({ cost, balance, t, onConfirm, onClose }: Props) {
  if (balance < cost) {
    return (
      <Sheet title="אין מספיק יצירות כרגע" onClose={onClose}>
        <p className="text-ink-2">
          {balance === 0 ? 'לא נשארו לך יצירות.' : `נשארו לך ${balance === 1 ? 'יצירה אחת' : `${balance} יצירות`}, וצריך ${cost}.`} אפשר להוסיף יצירות בחשבון.
        </p>
        <div className="flex flex-col gap-2">
          <Button to="/account">מעבר לחשבון שלי</Button>
          <Button variant="ghost" onClick={onClose}>לא עכשיו</Button>
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet title={`זה ישתמש ב-${cost} יצירות`} onClose={onClose}>
      <dl className="flex gap-3">
        {[['יש לך עכשיו', balance], ['יישארו אחרי זה', balance - cost]].map(([label, n]) => (
          <div key={label} className="flex flex-1 flex-col rounded-button bg-bg p-4">
            <dt className="type-small text-ink-2">{label}</dt>
            <dd className="type-h1">{n}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-col gap-2">
        <Button onClick={onConfirm}>{t('כן, צור', 'כן, צרי', 'כן, צרו')}</Button>
        <Button variant="ghost" onClick={onClose}>לא עכשיו</Button>
      </div>
    </Sheet>
  )
}
