import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Copy, ImageDown, Loader2, RotateCcw, Trash2, Upload, Wand2 } from 'lucide-react'
import type { ResolvedAsset, WorkbenchCard, XhsCardKind, XhsPaletteKey, XhsSceneKey } from '../types'
import { IMAGE_SPEC, PALETTE_KEYS, SCENE_KEYS, TEXT_LAYER_SPEC, XHS_LIMITS, paletteLabel, sceneLabel } from '../lib/config'
import { CARD_KIND_LABEL } from '../lib/xhsDesign'

interface Props {
  card: WorkbenchCard
  index: number
  total: number
  canWrite: boolean
  onPatch: (patch: Partial<WorkbenchCard>) => void
  onDuplicate: () => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
  /** 替换配图：不传 asset 时走「命中优先 AI 素材」（mode='svg' 时强制设计渲染器） */
  onReplace: (asset?: ResolvedAsset, mode?: 'auto' | 'svg') => void
  onRollback: () => void
}

/** 安全区越界估算：按字号把文字折算为行数，判断是否超出安全区高度（H-11） */
export function estimateOverflow(card: WorkbenchCard): { overflow: boolean; lines: number; capacity: number; text: string } {
  const { safeArea, fontSize } = card.textLayer
  const canvasW = IMAGE_SPEC.width
  const canvasH = IMAGE_SPEC.height
  const availableW = Math.max(1, canvasW - safeArea.left - safeArea.right)
  const availableH = Math.max(1, canvasH - safeArea.top - safeArea.bottom)
  const charsPerLine = Math.max(1, Math.floor(availableW / fontSize))
  const lineHeight = Math.round(fontSize * 1.35)
  const titleLines = Math.max(1, Math.ceil((card.renderText.title || card.title).length / charsPerLine))
  const bodyCharsPerLine = Math.max(1, Math.floor(availableW / Math.max(12, TEXT_LAYER_SPEC.lineFontSize)))
  const bodyLines = (card.renderText.lines.length ? card.renderText.lines : card.lines).reduce(
    (sum, line) => sum + Math.max(1, Math.ceil(line.length / bodyCharsPerLine)),
    0,
  )
  const usedLines = titleLines + bodyLines
  const capacity = Math.max(1, Math.floor(availableH / lineHeight))
  return {
    overflow: usedLines > capacity,
    lines: usedLines,
    capacity,
    text: `安全区估算：占用 ${usedLines} 行 / 容量 ${capacity} 行`,
  }
}

/**
 * 单卡编辑器（FR-76 / XF-15）。
 * 文案字段（title / lines）与图片字段（assetId / imageUrl）分开提交，
 * 改文案不重置图片、换图片不重置文案（浅合并由 lib/xhsWorkbench.updateCard 保证）。
 */
export default function CardEditor({
  card,
  index,
  total,
  canWrite,
  onPatch,
  onDuplicate,
  onDelete,
  onMove,
  onReplace,
  onRollback,
}: Props) {
  const [busy, setBusy] = useState<'auto' | 'svg' | null>(null)
  /** Q-33：本地上传前必须由人工确认素材自有或已获授权（默认未勾选 → 禁止上传） */
  const [rightsAck, setRightsAck] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)
  const overflow = estimateOverflow(card)
  const contrastOk = card.textLayer.contrastRatio >= TEXT_LAYER_SPEC.minContrastRatio

  const handleReplace = async (mode: 'auto' | 'svg') => {
    setBusy(mode)
    try {
      onReplace(undefined, mode)
    } finally {
      setBusy(null)
    }
  }

  const handleFile = (file: File) => {
    if (!rightsAck) return
    const reader = new FileReader()
    reader.onload = () => {
      const url = String(reader.result ?? '')
      if (!url) return
      const img = new Image()
      img.onload = () => {
        const asset: ResolvedAsset = {
          url,
          provider: 'user-upload',
          source: 'user-upload',
          fallback: false,
          width: img.naturalWidth,
          height: img.naturalHeight,
          model: 'user-upload',
        }
        onReplace(asset)
      }
      img.onerror = () => {
        onReplace({
          url,
          provider: 'user-upload',
          source: 'user-upload',
          fallback: false,
          width: IMAGE_SPEC.width,
          height: IMAGE_SPEC.height,
          model: 'user-upload',
        })
      }
      img.src = url
    }
    reader.readAsDataURL(file)
  }

  return (
    <section className="card card-pad">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded bg-[#1F3A5F] px-1.5 py-0.5 text-[11px] font-semibold text-white">{card.badge}</span>
          <span className="section-title">卡片 {index + 1} / {total}</span>
          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">{CARD_KIND_LABEL[card.kind]}</span>
          {card.specOk ? (
            <span className="chip bg-[#EDF7F1] text-[11px] text-[#1B7A43]">规格达标 3:4</span>
          ) : (
            <span className="chip bg-[#FDF3F2] text-[11px] text-[#B42318]">规格不达标</span>
          )}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" className="btn-quiet btn-sm" disabled={!canWrite || index === 0} onClick={() => onMove(-1)} title="上移">
            <ArrowUp size={13} />
          </button>
          <button type="button" className="btn-quiet btn-sm" disabled={!canWrite || index === total - 1} onClick={() => onMove(1)} title="下移">
            <ArrowDown size={13} />
          </button>
          <button type="button" className="btn-quiet btn-sm" disabled={!canWrite} onClick={onDuplicate} title="复制卡片">
            <Copy size={13} />
          </button>
          <button type="button" className="btn-quiet btn-sm" disabled={!canWrite || total <= 1} onClick={onDelete} title="删除卡片">
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* ---------- 文案层 ---------- */}
      <div className="mt-3 grid grid-cols-1 gap-3 lg:grid-cols-2">
        <div className="space-y-2">
          <label className="block text-[12px] text-[#6B7280]">
            卡片类型
            <select
              className="input mt-1 w-full py-1.5 text-[13px]"
              value={card.kind}
              disabled={!canWrite}
              onChange={(e) => onPatch({ kind: e.target.value as XhsCardKind })}
            >
              {(Object.keys(CARD_KIND_LABEL) as XhsCardKind[]).map((k) => (
                <option key={k} value={k}>
                  {CARD_KIND_LABEL[k]}（{k}）
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[12px] text-[#6B7280]">
            卡片标题（≤{XHS_LIMITS.cardTitleMax} 字）
            <span className={`float-right ${card.title.length > XHS_LIMITS.cardTitleMax ? 'text-[#B42318]' : 'text-[#9AA3AF]'}`}>
              {card.title.length}/{XHS_LIMITS.cardTitleMax}
            </span>
            <input
              className="input mt-1 w-full py-1.5 text-[13px]"
              value={card.title}
              disabled={!canWrite}
              onChange={(e) => onPatch({ title: e.target.value.slice(0, XHS_LIMITS.cardTitleMax) })}
            />
          </label>

          <label className="block text-[12px] text-[#6B7280]">
            正文行（每行一条，最多 {XHS_LIMITS.cardLinesMax} 行）
            <span className="float-right text-[#9AA3AF]">{card.lines.length}/{XHS_LIMITS.cardLinesMax}</span>
            <textarea
              className="input mt-1 h-[92px] w-full py-1.5 text-[13px] leading-relaxed"
              value={card.lines.join('\n')}
              disabled={!canWrite}
              onChange={(e) =>
                onPatch({
                  lines: e.target.value
                    .split('\n')
                    .slice(0, XHS_LIMITS.cardLinesMax)
                    .map((l) => l.slice(0, 60)),
                })
              }
            />
          </label>

          <label className="block text-[12px] text-[#6B7280]">
            编号（badge）
            <input
              className="input mt-1 w-full py-1.5 text-[13px]"
              value={card.badge}
              disabled={!canWrite}
              onChange={(e) => onPatch({ badge: e.target.value.slice(0, 4) })}
            />
          </label>
        </div>

        {/* ---------- 视觉层 ---------- */}
        <div className="space-y-2">
          <label className="block text-[12px] text-[#6B7280]">
            场景（6 选 1，与引擎 SERVER_SCENES 一致）
            <select
              className="input mt-1 w-full py-1.5 text-[13px]"
              value={card.scene}
              disabled={!canWrite}
              onChange={(e) => onPatch({ scene: e.target.value as XhsSceneKey, imagePrompt: '' })}
            >
              {SCENE_KEYS.map((s) => (
                <option key={s} value={s}>
                  {sceneLabel(s)}（{s}）
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[12px] text-[#6B7280]">
            配色（5 选 1，与引擎 SERVER_PALETTES 一致）
            <select
              className="input mt-1 w-full py-1.5 text-[13px]"
              value={card.palette}
              disabled={!canWrite}
              onChange={(e) => onPatch({ palette: e.target.value as XhsPaletteKey, imagePrompt: '' })}
            >
              {PALETTE_KEYS.map((p) => (
                <option key={p} value={p}>
                  {paletteLabel(p)}（{p}）
                </option>
              ))}
            </select>
          </label>

          <div className={`rounded-lg px-3 py-2 text-[12px] leading-relaxed ${overflow.overflow ? 'bg-[#FDF3F2] text-[#B42318]' : 'bg-[#F4FBF7] text-[#1B7A43]'}`}>
            {overflow.text}
            {overflow.overflow ? ' · 已越界，请删减文字或缩小字号' : ' · 未越界'}
            <div className={contrastOk ? 'text-[#1B7A43]' : 'text-[#B42318]'}>
              文字/底色对比度 {card.textLayer.contrastRatio.toFixed(1)}:1（要求 ≥{TEXT_LAYER_SPEC.minContrastRatio}:1）
            </div>
          </div>

          <div className="rounded-lg border border-[#E6E8EC] p-3">
            <div className="text-[12px] font-medium text-[#1F2933]">配图来源（三选一，可回退）</div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-ghost btn-sm" disabled={!canWrite || busy !== null} onClick={() => handleReplace('auto')}>
                {busy === 'auto' ? <Loader2 size={13} className="animate-spin" /> : <Wand2 size={13} />}
                素材库 / AI 命中
              </button>
              <button type="button" className="btn-ghost btn-sm" disabled={!canWrite || busy !== null} onClick={() => handleReplace('svg')}>
                {busy === 'svg' ? <Loader2 size={13} className="animate-spin" /> : <ImageDown size={13} />}
                重新渲染 SVG
              </button>
              <button
                type="button"
                className="btn-ghost btn-sm"
                disabled={!canWrite || !rightsAck}
                onClick={() => fileRef.current?.click()}
                title={rightsAck ? '从本地选择图片（需 3:4、≥720×960）' : '请先勾选「素材自有或已获授权」'}
              >
                <Upload size={13} /> 本地上传
              </button>
              <button
                type="button"
                className="btn-quiet btn-sm"
                disabled={!canWrite || card.assetHistory.length === 0}
                onClick={onRollback}
                title={card.assetHistory.length ? `可回退 ${card.assetHistory.length} 次` : '没有可回退的历史素材'}
              >
                <RotateCcw size={13} /> 回退上一张
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) handleFile(file)
                  e.target.value = ''
                }}
              />
            </div>
            <div className="mt-2 text-[11.5px] leading-relaxed text-[#9AA3AF]">
              当前素材：{card.assetId ? card.assetId : '未绑定素材'} · 来源 {card.assetSource} · 规格要求 {IMAGE_SPEC.orientation}、
              ≥{IMAGE_SPEC.minWidth}×{IMAGE_SPEC.minHeight}、≤{Math.round(IMAGE_SPEC.maxBytes / 1024 / 1024)}MB（V-05 待核实，可配置）。
            </div>
            <label className="mt-1.5 flex cursor-pointer items-center gap-1.5 text-[11.5px] text-[#6B7280]">
              <input
                type="checkbox"
                checked={rightsAck}
                disabled={!canWrite}
                onChange={(e) => setRightsAck(e.target.checked)}
              />
              本地上传前确认：该素材为我方自有或已获得授权（Q-33，留痕在 assetHistory）
            </label>
            {card.assetHistory.length > 0 ? (
              <div className="mt-1.5 text-[11px] text-[#9AA3AF]">
                历史：{card.assetHistory.map((h, i) => `${i + 1}) ${h.source}${h.url ? '' : '（无图）'}`).join(' → ')}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
