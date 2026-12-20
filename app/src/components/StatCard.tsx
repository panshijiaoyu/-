import type { ReactNode } from 'react'

interface Props {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: 'navy' | 'gold' | 'green' | 'muted'
}

const TONES: Record<string, string> = {
  navy: 'bg-[#EEF2F8] text-[#1F3A5F]',
  gold: 'bg-[#FBF5EA] text-[#9A6B18]',
  green: 'bg-[#EDF7F1] text-[#1B7A43]',
  muted: 'bg-[#F0F2F5] text-[#6B7280]',
}

export default function StatCard({ label, value, hint, icon, tone = 'navy' }: Props) {
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs font-medium text-[#6B7280]">{label}</div>
          <div className="mt-2 text-[26px] font-semibold leading-none tracking-tight text-[#1F2933]">{value}</div>
        </div>
        {icon ? (
          <div className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${TONES[tone]}`}>{icon}</div>
        ) : null}
      </div>
      {hint ? <div className="mt-3 text-[11.5px] leading-relaxed text-[#6B7280]">{hint}</div> : null}
    </div>
  )
}
