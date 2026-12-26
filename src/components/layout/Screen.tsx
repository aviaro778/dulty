import { ArrowRight } from 'lucide-react'
import { type ReactNode, useEffect } from 'react'
import { IconButton, TabBar } from '@/components/ui'
import { cx } from '@/lib/cx'

interface Props {
  title: string
  header?: ReactNode
  footer?: ReactNode
  tabs?: boolean
  children: ReactNode
  className?: string
}

/** Every screen: fixed header, scrolling middle, fixed footer. A phone-width column on larger displays. */
export function Screen({ title, header, footer, tabs, children, className }: Props) {
  useEffect(() => {
    document.title = `${title} · Dulty`
  }, [title])
  return (
    <div className="mx-auto flex h-dvh max-w-app flex-col">
      {header && <header className="flex shrink-0 items-center gap-3 px-5 pt-[max(12px,env(safe-area-inset-top))] pb-2">{header}</header>}
      <main className={cx('flex flex-1 flex-col gap-5 overflow-y-auto *:shrink-0 overscroll-contain px-5 pt-3 pb-5', className)}>{children}</main>
      {footer && <div className={cx('flex shrink-0 flex-col gap-2 px-5 pt-2', tabs ? 'pb-3' : 'pb-safe')}>{footer}</div>}
      {tabs && <TabBar />}
    </div>
  )
}

export function BackButton({ onClick }: { onClick: () => void }) {
  return <IconButton icon={ArrowRight} label="חזרה" onClick={onClick} />
}

export function Loading() {
  return <p role="status" className="animate-breathe py-8 text-center text-ink-2">רגע אחד…</p>
}
