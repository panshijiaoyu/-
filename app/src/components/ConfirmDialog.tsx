import { AlertTriangle, X } from 'lucide-react'

interface Props {
  open: boolean
  title: string
  description?: string
  detail?: string
  confirmText?: string
  cancelText?: string
  tone?: 'danger' | 'primary'
  onConfirm: () => void
  onCancel: () => void
}

/**
 * 二次确认对话框：任何删除 / 清理动作都必须经过它。
 * 描述中必须写清影响条数。
 */
export default function ConfirmDialog({
  open,
  title,
  description,
  detail,
  confirmText = '确认删除',
  cancelText = '取消',
  tone = 'danger',
  onConfirm,
  onCancel,
}: Props) {
  if (!open) return null

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-[#101828]/40" onClick={onCancel} aria-hidden />
      <div
        className="fade-in relative w-full max-w-[420px] rounded-[14px] border border-[#E6E8EC] bg-white shadow-pop"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start gap-3 p-5 pb-4">
          <div
            className={`flex h-9 w-9 flex-none items-center justify-center rounded-lg ${
              tone === 'danger' ? 'bg-[#FDF3F2] text-[#B42318]' : 'bg-[#EEF2F8] text-[#1F3A5F]'
            }`}
          >
            <AlertTriangle size={17} />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-semibold text-[#1F2933]">{title}</h3>
            {description ? <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">{description}</p> : null}
            {detail ? (
              <p className="mt-2 rounded-lg bg-[#F5F6F8] px-3 py-2 text-[12.5px] leading-relaxed text-[#1F3A5F]">
                {detail}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onCancel} className="btn-quiet -mr-1 -mt-1 p-1.5" aria-label="关闭">
            <X size={16} />
          </button>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-[#E6E8EC] px-5 py-3.5">
          <button type="button" className="btn-ghost" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            type="button"
            className={tone === 'danger' ? 'btn bg-[#B42318] text-white hover:bg-[#96180f]' : 'btn-primary'}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  )
}
