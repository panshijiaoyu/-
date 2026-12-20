import type { ReactNode } from 'react'
import { Inbox } from 'lucide-react'

interface Props {
  text: string
  hint?: string
  action?: ReactNode
}

export default function EmptyState({ text, hint, action }: Props) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#F0F2F5] text-[#9AA3AF]">
        <Inbox size={18} />
      </div>
      <div className="mt-3 text-[13.5px] font-medium text-[#1F2933]">{text}</div>
      {hint ? <div className="mt-1 max-w-[360px] text-xs leading-relaxed text-[#6B7280]">{hint}</div> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  )
}
