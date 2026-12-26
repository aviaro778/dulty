import { Info } from 'lucide-react'
import type { ReactNode } from 'react'

/** Calm message for anything that went wrong. Never red. */
export function Notice({ children, action, onAction }: { children: ReactNode; action?: string; onAction?: () => void }) {
  return (
    <div role="alert" className="flex items-start gap-3 rounded-button bg-notice-soft p-4 text-notice">
      <Info size={22} strokeWidth={2} aria-hidden className="mt-0.5 shrink-0" />
      <div className="flex-1">
        <p>{children}</p>
        {action && <button type="button" onClick={onAction} className="min-h-touch font-semibold underline underline-offset-4">{action}</button>}
      </div>
    </div>
  )
}

export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return <Notice action="לנסות שוב" onAction={onRetry}>משהו השתבש בטעינה. שום דבר לא אבד.</Notice>
}
