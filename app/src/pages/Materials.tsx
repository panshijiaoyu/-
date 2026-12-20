import { useEffect, useState } from 'react'
import { Check, ImagePlus, Layers, Palette, Plus, Star, Trash2 } from 'lucide-react'
import { canAdmin, useAppStore } from '../store/useAppStore'
import type { ImageAsset, PaletteKey, SceneKey, StyleTheme } from '../types'
import SampleTag from '../components/SampleTag'
import AssetMatrix from '../components/AssetMatrix'
import { themeVars, tokenOf } from '../components/StylePreview'
import { shortDateTime } from '../lib/formatDate'
import { ASSET_MATRIX_SIZE, IMAGE_SPEC, paletteLabel, sceneLabel } from '../lib/config'
import { resolve } from '../lib/assetManifest'

function AssetImage({ asset, onDelete, disabled = false }: { asset: ImageAsset; onDelete: () => void; disabled?: boolean }) {
  const [failed, setFailed] = useState(false)
  return (
    <div className="group overflow-hidden rounded-xl border border-[#E6E8EC] bg-white">
      <div className="relative flex h-[124px] items-center justify-center bg-[#F5F6F8]">
        {failed ? (
          <span className="text-[12px] text-[#9AA3AF]">图片加载失败 · 已显示占位</span>
        ) : (
          <img
            src={asset.url}
            alt={asset.name}
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
        <button
          type="button"
          onClick={onDelete}
          disabled={disabled}
          className="absolute right-2 top-2 rounded-md bg-white/90 p-1.5 text-[#6B7280] opacity-0 shadow-card transition-opacity hover:text-[#B42318] group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-40"
          title={disabled ? '当前为「查看者」角色，无法删除配图' : '删除配图'}
        >
          <Trash2 size={13} />
        </button>
      </div>
      <div className="px-3 py-2">
        <div className="truncate text-[12.5px] font-medium text-[#1F2933]">{asset.name}</div>
        <div className="mt-0.5 truncate text-[11px] text-[#9AA3AF]" title={asset.url}>
          {asset.url}
        </div>
      </div>
    </div>
  )
}

function ThemeCard({ theme, isDefault, canSetDefault, onSetDefault }: {
  theme: StyleTheme
  isDefault: boolean
  canSetDefault: boolean
  onSetDefault: () => void
}) {
  return (
    <div
      className={`flex flex-col rounded-[14px] border bg-white p-4 transition-colors ${
        isDefault ? 'border-[#1F3A5F]' : 'border-[#E6E8EC]'
      }`}
    >
      <div className="flex h-11 overflow-hidden rounded-lg">
        {theme.swatch.map((c) => (
          <span key={c} className="flex-1" style={{ background: c }} />
        ))}
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
        <h3 className="text-[15px] font-semibold text-[#1F2933]">{theme.name}</h3>
        {isDefault ? (
          <span className="chip bg-[#1F3A5F] text-[11px] text-white">
            <Check size={11} /> 默认风格
          </span>
        ) : null}
      </div>
      <div className="mt-1 text-[12px] text-[#6B7280]">{theme.scene}</div>

      {/* 示例标题样式：直接用该风格的 token 渲染 */}
      <div
        className="lc-scope mt-3"
        style={{ ...themeVars(theme), padding: 16, borderRadius: 10 }}
      >
        <h4
          className="lc-title"
          data-deco={tokenOf(theme, '--lc-title-deco', 'none')}
          data-align={tokenOf(theme, '--lc-title-align', 'center')}
          data-num="01"
          style={{ margin: 0, fontSize: '17px' }}
        >
          2026 年银行从业考试日历
        </h4>
        <p className="lc-p" style={{ margin: '10px 0 0', fontSize: '12.5px' }}>
          示例正文：把全年考试节点做成一张时间表，一次性排完备考计划。
        </p>
      </div>

      <p className="mt-3 flex-1 text-[12px] leading-relaxed text-[#6B7280]">{theme.desc}</p>

      <button
        type="button"
        disabled={isDefault || !canSetDefault}
        onClick={onSetDefault}
        className="btn-ghost btn-sm mt-3 w-full"
      >
        <Star size={13} /> {isDefault ? '当前默认' : '设为默认风格'}
      </button>
    </div>
  )
}

export default function Materials() {
  const styles = useAppStore((s) => s.styles)
  const defaultStyleId = useAppStore((s) => s.defaultStyleId)
  const images = useAppStore((s) => s.images)
  const brand = useAppStore((s) => s.brand)
  const role = useAppStore((s) => s.role)
  const setDefaultStyle = useAppStore((s) => s.setDefaultStyle)
  const addImage = useAppStore((s) => s.addImage)
  const removeImage = useAppStore((s) => s.removeImage)
  const setBrand = useAppStore((s) => s.setBrand)
  const assetManifest = useAppStore((s) => s.assetManifest)
  const loadAssetManifest = useAppStore((s) => s.loadAssetManifest)
  const toggleAssetEnabled = useAppStore((s) => s.toggleAssetEnabled)

  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [matrixSelection, setMatrixSelection] = useState<{ scene: SceneKey; palette: PaletteKey } | null>(null)
  const admin = canAdmin(role)

  // 素材清单权威源 public/generated/manifest.json（缺失 / 为空时优雅降级：全部回退 design-svg）
  useEffect(() => {
    void loadAssetManifest()
  }, [loadAssetManifest])

  const entries = assetManifest.entries
  const aiAssets = entries.filter((e) => e.source === 'imagegen')
  const coveredCombos = new Set(aiAssets.filter((e) => e.enabled !== false).map((e) => `${e.scene}__${e.palette}`)).size

  const handleAdd = () => {
    if (addImage(url, name)) {
      setUrl('')
      setName('')
    }
  }

  return (
    <div className="space-y-5">
      {/* 风格库 */}
      <section className="card card-pad">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Palette size={16} className="text-[#1F3A5F]" />
              <span className="section-title">排版风格库（6 套）</span>
              <SampleTag />
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">
              风格 = 一组 CSS 变量。切换风格只替换变量，正文内容不搬家；默认风格用于新建文章。
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {styles.map((theme) => (
            <ThemeCard
              key={theme.id}
              theme={theme}
              isDefault={theme.id === defaultStyleId}
              canSetDefault={role !== 'VIEWER'}
              onSetDefault={() => setDefaultStyle(theme.id)}
            />
          ))}
        </div>
      </section>

      {/* 配图库 */}
      <section className="card card-pad">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ImagePlus size={16} className="text-[#1F3A5F]" />
              <span className="section-title">配图库</span>
              <SampleTag />
            </div>
            <p className="mt-1.5 text-[13px] text-[#6B7280]">
              输入图片地址即可加入素材库；加载失败会自动显示占位，不影响排版。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={role === 'VIEWER'}
              placeholder="https://… 图片地址"
              className="input w-[300px] py-1.5 text-[13px]"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={role === 'VIEWER'}
              placeholder="名称（可选）"
              className="input w-[150px] py-1.5 text-[13px]"
            />
            <button type="button" onClick={handleAdd} disabled={role === 'VIEWER'} className="btn-primary btn-sm">
              <Plus size={14} /> 添加
            </button>
          </div>
        </div>

        {images.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#D9DEE6] px-4 py-10 text-center text-[13px] text-[#6B7280]">
            配图库为空，添加第一张图片吧
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {images.map((asset) => (
              <AssetImage key={asset.id} asset={asset} onDelete={() => removeImage(asset.id)} disabled={role === 'VIEWER'} />
            ))}
          </div>
        )}
        <p className="mt-3 text-[11.5px] text-[#9AA3AF]">共 {images.length} 张 · 最近添加 {shortDateTime(images[0]?.createdAt)}</p>
      </section>

      {/* 场景素材库（6 场景 × 5 配色矩阵 · AI 预生成底图） */}
      <section className="card card-pad">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers size={16} className="text-[#1F3A5F]" />
              <span className="section-title">场景素材库（6 场景 × 5 配色矩阵）</span>
              <span className={`chip text-[11px] ${aiAssets.length > 0 ? 'bg-[#EDF7F1] text-[#1B7A43]' : 'bg-[#FDF8EE] text-[#9A6B18]'}`}>
                AI 素材 {aiAssets.length} 张 · 覆盖 {coveredCombos}/{ASSET_MATRIX_SIZE} 组合
              </span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#6B7280]">
              权威清单为 <code className="text-[#1F3A5F]">public/generated/manifest.json</code>（ImageGen 离线预生成，{IMAGE_SPEC.width}×{IMAGE_SPEC.height}、{IMAGE_SPEC.orientation}、底图无文字）。
              卡片配图命中优先用 AI 素材，未命中回退设计渲染器 SVG。禁用后该素材不参与命中（覆盖态存 <code className="text-[#1F3A5F]">asset_manifest_v1</code>）。
            </p>
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={() => void loadAssetManifest(true)}>
            重新读取 manifest
          </button>
        </div>

        {entries.length === 0 ? (
          <div className="mt-3 rounded-lg bg-[#F9FAFC] px-3 py-2 text-[12.5px] text-[#6B7280]">
            manifest.json 尚未就绪或为空：当前所有组合命中都会回退到设计渲染器（design-svg），页面功能不受影响。
          </div>
        ) : null}

        <div className="mt-4">
          <AssetMatrix
            entries={entries}
            selected={matrixSelection}
            canWrite={role !== 'VIEWER'}
            onSelect={(scene, palette) => setMatrixSelection({ scene, palette })}
            onToggle={(entry, enabled) => toggleAssetEnabled(entry.id, enabled)}
          />
        </div>

        {matrixSelection ? (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-[#E6E8EC] p-3">
            <div className="text-[12.5px] text-[#1F2933]">
              已选组合：{sceneLabel(matrixSelection.scene)} × {paletteLabel(matrixSelection.palette)}
              <span className="ml-1 text-[11px] text-[#9AA3AF]">
                （{matrixSelection.scene} / {matrixSelection.palette}）
              </span>
            </div>
            {(() => {
              const resolved = resolve(matrixSelection.scene, matrixSelection.palette)
              return resolved.fallback ? (
                <span className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]">
                  未命中 AI 素材 → 回退设计渲染器（design-svg）
                </span>
              ) : (
                <div className="flex items-center gap-2">
                  <img src={resolved.url} alt={resolved.entry?.id ?? ''} className="h-16 w-12 rounded object-cover" />
                  <span className="chip bg-[#EDF7F1] text-[11px] text-[#1B7A43]">命中 AI 素材（imagegen-asset）</span>
                  <span className="text-[11px] text-[#9AA3AF]">{resolved.entry?.id}</span>
                </div>
              )
            })()}
          </div>
        ) : null}
      </section>

      {/* 品牌 VI */}
      <section className="card card-pad">
        <div className="section-title">品牌 VI（简版）</div>
        <p className="mt-1.5 text-[13px] text-[#6B7280]">
          设置品牌色后，导出物与预览中的品牌区块都会跟随；修改需要管理员权限。
        </p>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            <div>
              <label className="label">品牌名称</label>
              <input
                value={brand.name}
                disabled={!admin}
                onChange={(e) => setBrand({ name: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label className="label">品牌口号</label>
              <input
                value={brand.slogan}
                disabled={!admin}
                onChange={(e) => setBrand({ slogan: e.target.value })}
                className="input"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">品牌主色</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brand.primary}
                    disabled={!admin}
                    onChange={(e) => setBrand({ primary: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-[#E6E8EC] bg-white p-1 disabled:cursor-not-allowed"
                  />
                  <span className="text-[12.5px] text-[#6B7280]">{brand.primary}</span>
                </div>
              </div>
              <div>
                <label className="label">品牌点缀色</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={brand.accent}
                    disabled={!admin}
                    onChange={(e) => setBrand({ accent: e.target.value })}
                    className="h-9 w-12 cursor-pointer rounded-lg border border-[#E6E8EC] bg-white p-1 disabled:cursor-not-allowed"
                  />
                  <span className="text-[12.5px] text-[#6B7280]">{brand.accent}</span>
                </div>
              </div>
            </div>
            {!admin ? (
              <p className="text-[11.5px] text-[#9AA3AF]">当前角色不可修改品牌设置（需管理员）</p>
            ) : null}
          </div>

          <div className="rounded-xl border border-[#E6E8EC] p-4">
            <div className="text-[12px] text-[#9AA3AF]">色板预览</div>
            <div className="mt-2.5 flex h-16 overflow-hidden rounded-lg">
              <span className="flex-1" style={{ background: brand.primary }} />
              <span className="flex-1" style={{ background: brand.accent }} />
              <span className="flex-1" style={{ background: '#F5F6F8' }} />
              <span className="flex-1" style={{ background: '#FFFFFF' }} />
            </div>
            <div className="mt-4 flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[15px] font-bold"
                style={{ background: brand.primary, color: brand.accent }}
              >
                银
              </div>
              <div>
                <div className="text-[14px] font-semibold" style={{ color: brand.primary }}>
                  {brand.name}
                </div>
                <div className="text-[12px]" style={{ color: brand.accent }}>
                  {brand.slogan}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
