import { useState } from 'react'
import { Ban, CheckCircle2, Image as ImageIcon } from 'lucide-react'
import type { AssetManifestEntry, PaletteKey, SceneKey } from '../types'
import { PALETTE_KEYS, SCENE_KEYS, paletteLabel, paletteSwatch, sceneLabel, sceneUsage } from '../lib/config'

interface Props {
  entries: AssetManifestEntry[]
  selected?: { scene: SceneKey; palette: PaletteKey } | null
  onSelect?: (scene: SceneKey, palette: PaletteKey, entry?: AssetManifestEntry) => void
  onToggle?: (entry: AssetManifestEntry, enabled: boolean) => void
  canWrite?: boolean
}

type MatrixFilter = 'all' | 'enabled' | 'disabled' | 'empty'

const FILTERS: Array<{ key: MatrixFilter; label: string }> = [
  { key: 'all', label: '全部组合' },
  { key: 'enabled', label: '已启用 AI 素材' },
  { key: 'disabled', label: '已禁用' },
  { key: 'empty', label: '未入库（仅兜底）' },
]

/**
 * 6 场景 × 5 配色矩阵选择器（FR-79 / XF-17）。
 * 30 个组合全部可选；未定义组合（无 AI 素材）标注为「仅设计渲染兜底」，仍可选择（走 design-svg）。
 */
export default function AssetMatrix({ entries, selected, onSelect, onToggle, canWrite = false }: Props) {
  const [filter, setFilter] = useState<MatrixFilter>('all')

  const findEntry = (scene: SceneKey, palette: PaletteKey): AssetManifestEntry | undefined =>
    entries.find((e) => e.scene === scene && e.palette === palette)

  const matches = (entry: AssetManifestEntry | undefined): boolean => {
    if (filter === 'all') return true
    if (filter === 'empty') return !entry
    if (!entry) return false
    return filter === 'enabled' ? entry.enabled !== false : entry.enabled === false
  }

  const counts: Record<MatrixFilter, number> = {
    all: SCENE_KEYS.length * PALETTE_KEYS.length,
    enabled: 0,
    disabled: 0,
    empty: 0,
  }
  SCENE_KEYS.forEach((s) =>
    PALETTE_KEYS.forEach((p) => {
      const e = findEntry(s, p)
      if (!e) counts.empty += 1
      else if (e.enabled === false) counts.disabled += 1
      else counts.enabled += 1
    }),
  )

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-1.5">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={`chip border text-[11.5px] ${
              filter === f.key
                ? 'border-[#1F3A5F] bg-[#EEF2F8] text-[#1F3A5F]'
                : 'border-[#E6E8EC] bg-white text-[#6B7280] hover:border-[#C6CEDA]'
            }`}
          >
            {f.label}（{counts[f.key]}）
          </button>
        ))}
        {filter !== 'all' ? (
          <span className="text-[11px] text-[#9AA3AF]">不符合筛选的格子已淡化，仍可点击查看</span>
        ) : null}
      </div>
      <div className="overflow-x-auto">
      <table className="w-full min-w-[860px] border-separate border-spacing-1">
        <thead>
          <tr>
            <th className="th w-[150px] text-left">场景 / 配色</th>
            {PALETTE_KEYS.map((p) => (
              <th key={p} className="th text-left">
                <div className="flex items-center gap-1.5">
                  <span
                    className="inline-block h-3 w-3 rounded"
                    style={{ background: `linear-gradient(135deg, ${paletteSwatch(p).from}, ${paletteSwatch(p).to})`, border: `1px solid ${paletteSwatch(p).accent}` }}
                  />
                  <span>{paletteLabel(p)}</span>
                </div>
                <div className="text-[10.5px] font-normal text-[#9AA3AF]">{p}</div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SCENE_KEYS.map((scene) => (
            <tr key={scene}>
              <td className="td align-top">
                <div className="font-medium text-[#1F2933]">{sceneLabel(scene)}</div>
                <div className="mt-0.5 text-[11px] leading-snug text-[#9AA3AF]">{sceneUsage(scene)}</div>
                <div className="mt-0.5 text-[10.5px] text-[#C0C7D2]">{scene}</div>
              </td>
              {PALETTE_KEYS.map((palette) => {
                const entry = findEntry(scene, palette)
                const isActive = selected?.scene === scene && selected?.palette === palette
                const disabled = entry ? entry.enabled === false : false
                return (
                  <td key={`${scene}-${palette}`} className="align-top">
                    <button
                      type="button"
                      onClick={() => onSelect?.(scene, palette, entry)}
                      className={`h-full w-full rounded-lg border p-2 text-left transition-colors ${
                        isActive ? 'border-[#1F3A5F] bg-[#F4F8FF]' : 'border-[#E6E8EC] hover:border-[#C6CEDA]'
                      } ${disabled ? 'opacity-60' : ''} ${matches(entry) ? '' : 'opacity-25'}`}
                      title={
                        entry
                          ? `${entry.id} · ${entry.width}×${entry.height} · ${entry.model}${disabled ? ' · 已禁用（不参与命中）' : ''}`
                          : `${sceneLabel(scene)} × ${paletteLabel(palette)}：未入库 AI 素材，命中回退 design-svg`
                      }
                    >
                      {entry ? (
                        <div className="flex items-start gap-2">
                          {entry.url ? (
                            <img
                              src={entry.url}
                              alt={`${sceneLabel(scene)} · ${paletteLabel(palette)}`}
                              className="h-12 w-9 flex-none rounded object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <span className="flex h-12 w-9 flex-none items-center justify-center rounded bg-[#F0F2F5] text-[#9AA3AF]">
                              <ImageIcon size={14} />
                            </span>
                          )}
                          <div className="min-w-0">
                            <div className={`flex items-center gap-1 text-[11.5px] font-medium ${disabled ? 'text-[#9AA3AF]' : 'text-[#1B7A43]'}`}>
                              {disabled ? <Ban size={11} /> : <CheckCircle2 size={11} />}
                              {disabled ? '已禁用' : 'AI 素材'}
                            </div>
                            <div className="truncate text-[10.5px] text-[#9AA3AF]" title={entry.id}>
                              {entry.model}
                            </div>
                            <div className="text-[10.5px] text-[#9AA3AF]">
                              {entry.width}×{entry.height}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="text-[11.5px] text-[#9AA3AF]">
                          <div className="font-medium text-[#6B7280]">仅设计渲染兜底</div>
                          <div className="text-[10.5px]">未入库 AI 素材</div>
                        </div>
                      )}
                    </button>
                    {entry ? (
                      <div className="mt-1 flex items-center justify-end">
                        <button
                          type="button"
                          disabled={!canWrite}
                          onClick={() => onToggle?.(entry, !(entry.enabled !== false))}
                          className="btn-quiet btn-sm text-[10.5px] disabled:opacity-30"
                          title={canWrite ? '禁用后该素材不参与命中（文件 manifest 仍为权威源）' : '当前角色不可写'}
                        >
                          {entry.enabled !== false ? '禁用' : '启用'}
                        </button>
                      </div>
                    ) : null}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <div className="mt-2 text-[11.5px] text-[#9AA3AF]">
        30 个组合全部可选：命中 AI 素材优先用 <code>/generated/*.png</code>（provider=imagegen-asset）；未命中回退设计渲染器
        design-svg。禁用素材不参与命中；底图恒无文字，文字由渲染层叠加。
      </div>
    </div>
  )
}
