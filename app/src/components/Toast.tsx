import { useEffect } from 'react'
import { AlertTriangle, CheckCircle2, Info, XCircle } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

const STYLES: Record<string, { wrap: string; icon: typeof Info }> = {
  success: { wrap: 'border-[#BFE5CE] bg-[#F0FAF4] text-[#1B7A43]', icon: CheckCircle2 },
  error: { wrap: 'border-[#F3C6C2] bg-[#FDF3F2] text-[#B42318]', icon: XCircle },
  warn: { wrap: 'border-[#F0DDB4] bg-[#FDF8EE] text-[#9A6B18]', icon: AlertTriangle },
  info: { wrap: 'border-[#D6DEEC] bg-[#F4F7FC] text-[#1F3A5F]', icon: Info },
}

export default function Toast() {
  const toast = useAppStore((s) => s.toast)
  const clearToast = useAppStore((s) => s.clearToast)

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => clearToast(), 3200)
    return () => window.clearTimeout(timer)
  }, [toast, clearToast])

  if (!toast) return null
  const style = STYLES[toast.kind] ?? STYLES.info
  const Icon = style.icon

  return (
    <div className="pointer-events-none fixed bottom-6 right-6 z-[80] flex justify-end">
      <div
        className={`fade-in flex max-w-[420px] items-start gap-2.5 rounded-xl border px-4 py-3 shadow-pop ${style.wrap}`}
        role="status"
      >
        <Icon size={16} className="mt-0.5 flex-none" />
        <div className="text-[13px] leading-relaxed">{toast.text}</div>
        <button
          type="button"
          onClick={clearToast}
          className="pointer-events-auto ml-1 flex-none text-[12px] opacity-50 hover:opacity-100"
        >
          关闭
        </button>
      </div>
    </div>
  )
}
