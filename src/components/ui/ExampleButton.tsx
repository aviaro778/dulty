import type { LucideIcon } from 'lucide-react'

export function ExampleButton({ icon: Icon, label, onClick }: { icon: LucideIcon; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="type-small flex min-h-button items-center gap-2 rounded-button border border-line bg-surface px-3 text-start font-medium! transition-opacity active:opacity-70"
    >
      <Icon size={22} strokeWidth={2} aria-hidden className="shrink-0 text-primary" />
      {label}
    </button>
  )
}
