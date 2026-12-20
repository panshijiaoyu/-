import type { Platform } from '../types'
import { PLATFORM_META } from '../lib/platform'

interface Props {
  platform: Platform
  size?: 'sm' | 'md'
}

export default function PlatformBadge({ platform, size = 'sm' }: Props) {
  const meta = PLATFORM_META[platform]
  const cls = size === 'md' ? 'px-2.5 py-1 text-xs' : 'px-2 py-0.5 text-[11px]'
  return <span className={`chip ${cls} ${meta.tone}`}>{meta.label}</span>
}
