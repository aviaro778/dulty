import type { Tool } from '@shared/types.ts'
import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cx } from '@/lib/cx'
import { toolMeta } from '@/lib/options'
import type { T } from '@/lib/t'
import { Bidi } from './Bidi'
import { Button } from './Button'
import { Tag } from './Tag'

const SIZES = { sm: 'size-10 rounded-input type-body', md: 'size-12 rounded-input type-body-l', lg: 'size-15 rounded-button type-h1' }

/** A letter tile. The catalog has no logos of other companies. */
export function ToolIcon({ name, size = 'md' }: { name: string; size?: keyof typeof SIZES }) {
  return (
    <span aria-hidden className={cx('flex shrink-0 items-center justify-center bg-primary-soft font-bold! text-primary-pressed', SIZES[size])}>
      {name[0]}
    </span>
  )
}

interface Props {
  tool: Tool
  /** Why it fits this request. */
  reason?: string
  t: T
  /** False when a newer card on the screen holds the primary button. */
  primary?: boolean
}

export function RecommendedToolCard({ tool, reason, t, primary = true }: Props) {
  return (
    <article className="flex flex-col gap-3 rounded-card border-2 border-primary bg-surface p-4 shadow-card">
      <div className="flex items-start gap-3">
        <ToolIcon name={tool.name} />
        <div className="min-w-0 flex-1">
          <h2 className="type-h2"><bdi>{tool.name}</bdi></h2>
          <p className="type-small text-ink-2">{toolMeta(tool)}</p>
        </div>
        <Tag>מומלץ</Tag>
      </div>
      <p className="text-ink-2"><Bidi>{reason ?? tool.description}</Bidi></p>
      <Button to={`/tools/${tool.slug}`} variant={primary ? 'primary' : 'secondary'}>
        {t('תראה לי איך', 'תראי לי איך', 'תראו לי איך')}
      </Button>
    </article>
  )
}

export function CompactToolCard({ tool, reason }: Pick<Props, 'tool' | 'reason'>) {
  return (
    <Link to={`/tools/${tool.slug}`} className="flex min-h-button items-center gap-3 rounded-card border border-line bg-surface p-3">
      <ToolIcon name={tool.name} size="sm" />
      <span className="min-w-0 flex-1">
        <bdi className="block font-semibold">{tool.name}</bdi>
        <span className="type-small block text-ink-2"><Bidi>{reason ?? tool.description}</Bidi></span>
      </span>
      <ChevronLeft size={20} strokeWidth={2} aria-hidden className="shrink-0 text-muted" />
    </Link>
  )
}
