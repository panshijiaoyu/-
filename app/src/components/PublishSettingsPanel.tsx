import { useState } from 'react'
import { CalendarClock, Copy, Link2, RotateCcw, Share2, Sparkles, Undo2 } from 'lucide-react'
import type { Article } from '../types'
import { MAX_RETURN_COUNT, useAppStore } from '../store/useAppStore'
import { buildAiLabelText } from '../lib/exportHtml'
import { dayOffset } from '../lib/formatDate'

interface Props {
  article: Article
  disabled?: boolean
}

export default function PublishSettingsPanel({ article, disabled = false }: Props) {
  const schedulePublish = useAppStore((s) => s.schedulePublish)
  const generateShare = useAppStore((s) => s.generateShare)
  const revokeShare = useAppStore((s) => s.revokeShare)
  const rejectArticle = useAppStore((s) => s.rejectArticle)
  const revertToDraft = useAppStore((s) => s.revertToDraft)
  const updateArticle = useAppStore((s) => s.updateArticle)
  const notify = useAppStore((s) => s.notify)
  const publishRecords = useAppStore((s) => s.publishRecords)
  const aiTemplate = useAppStore((s) => s.aiLabelTemplate)

  const [scheduleAt, setScheduleAt] = useState(`${dayOffset(1)}T09:00`)
  const [rejectReason, setRejectReason] = useState('')

  const scheduled = publishRecords.find((r) => r.articleId === article.id && r.status === 'scheduled')
  const sharePath = article.shareToken ? `${window.location.origin}/share/${article.shareToken}` : ''
  const aiText = buildAiLabelText(article, aiTemplate)

  const copyLink = async () => {
    if (!sharePath) return
    try {
      await navigator.clipboard.writeText(sharePath)
      notify('分享链接已复制到剪贴板', 'success')
    } catch {
      notify(`复制失败，请手动复制：${sharePath}`, 'warn')
    }
  }

  const canSchedule = article.status === 'READY'
  const canReject = article.status === 'HUMAN_REVIEWED' || article.status === 'READY'

  return (
    <div className="space-y-3">
      {/* 状态与退回 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="flex items-center justify-between">
          <div className="text-[13px] font-semibold text-[#1F2933]">流程状态</div>
          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">退回 {article.returnCount} 次</span>
        </div>
        <p className="mt-2 text-[12px] leading-relaxed text-[#6B7280]">
          DRAFT → 事实全部核实 → 合规预检通过 → 提交人工复核 → 设为可发布（READY）→ 排期 / 发布。
          编辑正文会触发内容指纹校验，READY 及之后状态将回退为草稿。
        </p>
        {article.returnCount >= MAX_RETURN_COUNT ? (
          <p className="mt-2 rounded-lg bg-[#FDF3F2] px-2.5 py-2 text-[12px] font-medium text-[#B42318]">
            已终止，建议放弃该选题（退回已达 {MAX_RETURN_COUNT} 次）
          </p>
        ) : null}
        <div className="mt-3">
          <label className="label">退回原因（选填，会留痕到操作流水与发布页）</label>
          <input
            value={rejectReason}
            disabled={disabled || !canReject}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="例：第 2 段数据缺少权威来源 / 标题有极限词"
            className="input py-1.5 text-[13px]"
          />
        </div>
        <div className="mt-2.5 flex items-center gap-2">
          <button
            type="button"
            disabled={disabled || !canReject}
            title={canReject ? '退回修改（计一次退回）' : '仅「已人工复核 / 可发布」状态可退回'}
            onClick={() => {
              rejectArticle(article.id, rejectReason)
              setRejectReason('')
            }}
            className="btn-danger btn-sm"
          >
            <Undo2 size={13} /> 退回修改
          </button>
          <button
            type="button"
            disabled={disabled || article.status === 'DRAFT'}
            title="转为草稿（清空合规结论；已复核及之后状态计一次退回）"
            onClick={() => revertToDraft(article.id)}
            className="btn-ghost btn-sm"
          >
            <RotateCcw size={13} /> 转为草稿
          </button>
        </div>
        {article.lastReturnReason ? (
          <p className="mt-2 rounded-lg bg-[#FDF8EE] px-2.5 py-2 text-[11.5px] leading-relaxed text-[#9A6B18]">
            最近退回原因：{article.lastReturnReason}
          </p>
        ) : null}
        {article.status === 'REJECTED' ? (
          <p className="mt-2 text-[11.5px] text-[#9AA3AF]">当前为「已退回」，需先修改并重新提交人工复核，才能再次退回。</p>
        ) : null}
      </div>

      {/* 排期 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1F2933]">
          <CalendarClock size={15} /> 排期发布
        </div>
        {scheduled ? (
          <div className="mt-2 rounded-lg bg-[#EEF2F8] px-2.5 py-2 text-[12px] text-[#1F3A5F]">
            已排期：{scheduled.scheduledAt}（可在「发布管理 › 已排期」调整或直接标记发布）
          </div>
        ) : null}
        <div className="mt-2.5 flex items-center gap-2">
          <input
            type="datetime-local"
            value={scheduleAt}
            disabled={disabled || !canSchedule}
            onChange={(e) => setScheduleAt(e.target.value)}
            className="input flex-1"
          />
          <button
            type="button"
            disabled={disabled || !canSchedule}
            onClick={() => schedulePublish(article.id, scheduleAt.replace('T', ' '))}
            className="btn-primary btn-sm flex-none"
          >
            排期
          </button>
        </div>
        {!canSchedule ? (
          <p className="mt-2 text-[11.5px] text-[#9AA3AF]">仅「可发布（READY）」状态可排期</p>
        ) : null}
      </div>

      {/* 分享 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1F2933]">
          <Link2 size={15} /> 只读分享
        </div>
        {article.shareToken ? (
          <>
            <div className="mt-2 break-all rounded-lg bg-[#F9FAFC] px-2.5 py-2 text-[11.5px] text-[#2C4E7A]">
              {sharePath}
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button type="button" className="btn-ghost btn-sm" onClick={copyLink}>
                <Copy size={13} /> 复制链接
              </button>
              <button
                type="button"
                disabled={disabled}
                className="btn-danger btn-sm"
                onClick={() => revokeShare(article.id)}
              >
                撤销
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            disabled={disabled}
            onClick={() => generateShare(article.id)}
            className="btn-ghost btn-sm mt-2.5 w-full"
          >
            <Share2 size={13} /> 生成只读分享链接
          </button>
        )}
        <p className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">
          分享页只读渲染当前内容与风格，不显示任何编辑 / 删除 / 切换风格按钮。
        </p>
      </div>

      {/* AI 标识 */}
      <div className="rounded-xl border border-[#E6E8EC] bg-white p-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[#1F2933]">
            <Sparkles size={15} /> AI 辅助生成标识
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#6B7280]">
            <input
              type="checkbox"
              checked={article.aiLabel}
              disabled={disabled}
              onChange={(e) => updateArticle(article.id, { aiLabel: e.target.checked })}
              className="h-3.5 w-3.5 accent-[#1F3A5F]"
            />
            {article.aiLabel ? '已开启' : '已关闭'}
          </label>
        </div>
        <div className="mt-2.5 rounded-lg bg-[#F9FAFC] px-2.5 py-2 text-[12px] leading-relaxed text-[#3A4655]">
          {article.aiLabel ? aiText : '关闭后文章不显示 AI 标识（将无法设为可发布）'}
        </div>
        <p className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">
          文案随真实复核状态变化：未复核写「尚未完成人工复核」，已复核才写「已经过人工复核」。模板可在系统设置中修改。
        </p>
      </div>
    </div>
  )
}
