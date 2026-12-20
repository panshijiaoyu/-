import type { ReactNode } from 'react'

interface Props {
  title: string
  desc?: string
  right?: ReactNode
  className?: string
}

export default function PageHeader({ title, desc, right, className = '' }: Props) {
  return (
    <div className={`mb-5 flex flex-wrap items-end justify-between gap-3 ${className}`}>
      <div className="min-w-0">
        <h2 className="text-[19px] font-semibold leading-tight tracking-tight text-[#1F2933]">{title}</h2>
        {desc ? <p className="mt-1.5 max-w-[720px] text-[13px] leading-relaxed text-[#6B7280]">{desc}</p> : null}
      </div>
      {right ? <div className="flex flex-none items-center gap-2">{right}</div> : null}
    </div>
  )
}
