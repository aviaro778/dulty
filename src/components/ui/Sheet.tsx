import { type ReactNode, useEffect, useRef } from 'react'

/** Bottom sheet on the native dialog: focus stays inside, Escape and a tap outside close it. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className="mx-auto mt-auto mb-0 max-h-[90dvh] w-full max-w-app animate-rise rounded-t-sheet bg-surface text-ink backdrop:animate-fade backdrop:bg-overlay"
    >
      <div className="flex flex-col gap-4 px-5 pt-3 pb-safe">
        <div aria-hidden className="h-1 w-12 self-center rounded-pill bg-track" />
        <h2 className="type-h1">{title}</h2>
        {children}
      </div>
    </dialog>
  )
}
