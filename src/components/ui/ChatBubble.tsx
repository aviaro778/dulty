import { cx } from '@/lib/cx'
import { Bidi } from './Bidi'

export function ChatBubble({ from, children }: { from: 'user' | 'dulty'; children: string }) {
  return (
    <div
      className={cx(
        'max-w-[85%] rounded-card px-4 py-3 wrap-break-word whitespace-pre-line',
        from === 'user' ? 'self-start rounded-es-[6px] bg-primary text-surface' : 'self-end rounded-ee-[6px] border border-line bg-surface',
      )}
    >
      <span className="sr-only">{from === 'user' ? 'ההודעה שלך: ' : 'Dulty: '}</span>
      <Bidi>{children}</Bidi>
    </div>
  )
}

/** Shown while Dulty is thinking. */
export function TypingBubble() {
  return (
    <div role="status" className="self-end rounded-card rounded-ee-[6px] border border-line bg-surface px-4 py-3 text-ink-2">
      <span className="animate-breathe">רגע, בודקים מה מתאים…</span>
    </div>
  )
}
