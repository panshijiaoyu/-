import type { ArticleStatus } from '../types'
import { STATUS_META } from '../lib/platform'

interface Props {
  status: ArticleStatus
  size?: 'sm' | 'md'
  withDot?: boolean
}

export default function StatusBadge({ status, size = 'sm', withDot = true }: Props) {
  const meta = STATUS_META[status]
  const sizeCls = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
  return (
    <span className={`chip ${sizeCls} ${meta.tone}`} title={meta.hint}>
      {withDot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {meta.label}
    </span>
  )
}
