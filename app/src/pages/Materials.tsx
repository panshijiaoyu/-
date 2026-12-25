import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, ImagePlus, Layers, Palette, Plus, Search, Star, Trash2, Upload } from 'lucide-react'
import { canAdmin, useAppStore } from '../store/useAppStore'
import type { ImageAsset, PaletteKey, SceneKey, StyleTheme } from '../types'
import SampleTag from '../components/SampleTag'
import AssetMatrix from '../components/AssetMatrix'
import { themeVars, tokenOf } from '../components/StylePreview'
import { shortDateTime } from '../lib/formatDate'
import { ASSET_MATRIX_SIZE, IMAGE_SPEC, paletteLabel, sceneLabel } from '../lib/config'
import { resolve } from '../lib/assetManifest'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024
const MAX_STORED_DATA_URL = 1_800_000

function parseTags(input: string): string[] {
  return Array.from(new Set(input.split(/[,，\s]+/).map((t) => t.trim()).filter(Boolean))).slice(0, 6)
}

/** 读取本地图片并压缩到最长边 1280（JPEG），返回尺寸与 dataURL */
function compressImage(file: File): Promise<{ dataUrl: string; width: number; height: number }> {
  return new Promise((resolvePromise, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('读取文件失败，请重试'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('无法解析该图片文件，请更换图片'))
      img.onload = () => {
        const w = img.naturalWidth
        const h = img.naturalHeight
        if (w < 200 || h < 200) {
          reject(new Error(`图片尺寸过小（${w}×${h}），请上传不小于 200×200 的图片`))
          return
        }
        if (w > 6000 || h > 6000) {
          reject(new Error(`图片尺寸过大（${w}×${h}），请上传不超过 6000×6000 的图片`))
          return
        }
        const scale = Math.min(1, 1280 / Math.max(w, h))
        const outW = Math.max(1, Math.round(w * scale))
        const outH = Math.max(1, Math.round(h * scale))
        const canvas = document.createElement('canvas')
        canvas.width = outW
        canvas.height = outH
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('当前浏览器不支持图片压缩'))
          return
        }
        ctx.drawImage(img, 0, 0, outW, outH)
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
        if (dataUrl.length > MAX_STORED_DATA_URL) {
          reject(new Error('图片压缩后仍过大，请换一张更小的图片或改用外链地址'))
          return
        }
        resolvePromise({ dataUrl, width: w, height: h })
      }
      img.src = String(reader.result ?? '')
    }
    reader.readAsDataURL(file)
  })
}

function AssetImage({
  asset,
  onDelete,
  disabled = false,
  referencedTitles,
}: {
  asset: ImageAsset
  onDelete: () => void
  disabled?: boolean
  referencedTitles: string[]
}) {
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
        <span className="absolute left-2 top-2 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-[#3A4655] shadow-card">
          {asset.source === 'upload' ? '本地上传' : '外链'}
        </span>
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
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#9AA3AF]">
          {asset.width && asset.height ? (
            <span>
              {asset.width}×{asset.height}
            </span>
          ) : null}
          <span
            className={`chip text-[10px] ${
              referencedTitles.length > 0 ? 'bg-[#EEF2F8] text-[#2C4E7A]' : 'bg-[#F0F2F5] text-[#9AA3AF]'
            }`}
            title={referencedTitles.length > 0 ? `被引用：${referencedTitles.join('、')}` : '暂无文章引用该配图'}
          >
            {referencedTitles.length > 0 ? `被 ${referencedTitles.length} 篇文章引用` : '未被引用'}
          </span>
        </div>
        {asset.tags && asset.tags.length > 0 ? (
          <div className="mt-1.5 flex flex-wrap gap-1">
            {asset.tags.map((t) => (
              <span key={t} className="chip bg-[#F5F6F8] text-[10px] text-[#6B7280]">
                #{t}
              </span>
            ))}
          </div>
        ) : null}
        <div className="mt-1 truncate text-[11px] text-[#9AA3AF]" title={asset.source === 'upload' ? `本地图片数据（${asset.url.length} 字符）` : asset.url}>
          {asset.source === 'upload' ? `本地图片 · ${Math.round(asset.url.length / 1024)} KB` : asset.url}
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
  const articles = useAppStore((s) => s.articles)

  const [url, setUrl] = useState('')
  const [name, setName] = useState('')
  const [tagsInput, setTagsInput] = useState('')
  const [imgKeyword, setImgKeyword] = useState('')
  const [uploading, setUploading] = useState(false)
  const [uploadError, setUploadError] = useState('')
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [matrixSelection, setMatrixSelection] = useState<{ scene: SceneKey; palette: PaletteKey } | null>(null)
  const admin = canAdmin(role)

  // 素材清单权威源 public/generated/manifest.json（缺失 / 为空时优雅降级：全部回退 design-svg）
  useEffect(() => {
    void loadAssetManifest()
  }, [loadAssetManifest])

  const entries = assetManifest.entries
  const aiAssets = entries.filter((e) => e.source === 'imagegen')
  const coveredCombos = new Set(aiAssets.filter((e) => e.enabled !== false).map((e) => `${e.scene}__${e.palette}`)).size

  // 每张配图被哪些文章引用（image 块 imageUrl 或正文文本包含该地址）
  const refsByImage = useMemo(() => {
    const map = new Map<string, string[]>()
    images.forEach((img) => {
      const titles = articles
        .filter((a) => a.blocks.some((b) => b.imageUrl === img.url || (b.text ?? '').includes(img.url)))
        .map((a) => a.title || '（未命名文章）')
      map.set(img.id, titles)
    })
    return map
  }, [images, articles])

  const filteredImages = useMemo(() => {
    const kw = imgKeyword.trim().toLowerCase()
    if (!kw) return images
    return images.filter((img) =>
      [img.name, img.url, ...(img.tags ?? [])].some((v) => v.toLowerCase().includes(kw)),
    )
  }, [images, imgKeyword])

  const handleAdd = () => {
    if (addImage(url, name, { tags: parseTags(tagsInput), source: 'url' })) {
      setUrl('')
      setName('')
      setTagsInput('')
    }
  }

  const handleUpload = async (file: File | undefined | null) => {
    if (!file) return
    setUploadError('')
    if (!file.type.startsWith('image/')) {
      setUploadError(`仅支持图片文件（当前为 ${file.type || '未知类型'}）`)
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setUploadError(`文件过大（${(file.size / 1024 / 1024).toFixed(1)} MB），请上传 10 MB 以内的图片`)
      return
    }
    setUploading(true)
    try {
      const { dataUrl, width, height } = await compressImage(file)
      const ok = addImage(dataUrl, name || file.name.replace(/\.[^.]+$/, ''), {
        tags: parseTags(tagsInput),
        width,
        height,
        source: 'upload',
      })
      if (ok) {
        setName('')
        setTagsInput('')
      }
    } catch (err) {
      setUploadError((err as Error).message || '图片上传失败，请重试')
    } finally {
      setUploading(false)
      if (fileRef.current) fileRef.current.value = ''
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
              支持本地上传（自动压缩到最长边 1280，校验 200×200 ~ 6000×6000）或输入图片地址；可加标签，卡片会显示被哪些文章引用。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void handleUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={role === 'VIEWER' || uploading}
              className="btn-primary btn-sm"
            >
              <Upload size={14} /> {uploading ? '处理中…' : '上传本地图片'}
            </button>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={role === 'VIEWER'}
              placeholder="或粘贴 https://… 图片地址"
              className="input w-[260px] py-1.5 text-[13px]"
            />
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={role === 'VIEWER'}
              placeholder="名称（可选）"
              className="input w-[130px] py-1.5 text-[13px]"
            />
            <input
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              disabled={role === 'VIEWER'}
              placeholder="标签，逗号分隔"
              className="input w-[140px] py-1.5 text-[13px]"
            />
            <button type="button" onClick={handleAdd} disabled={role === 'VIEWER'} className="btn-ghost btn-sm">
              <Plus size={14} /> 添加外链
            </button>
          </div>
        </div>

        {uploadError ? (
          <div className="mt-3 rounded-lg bg-[#FDF3F2] px-3 py-2 text-[12px] text-[#B42318]" role="alert">
            {uploadError}
          </div>
        ) : null}

        {images.length > 0 ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA3AF]" />
              <input
                value={imgKeyword}
                onChange={(e) => setImgKeyword(e.target.value)}
                placeholder="按名称 / 标签 / 地址筛选配图"
                className="input w-[240px] py-1.5 pl-7 text-[13px]"
              />
            </div>
            {imgKeyword ? <span className="text-[11.5px] text-[#9AA3AF]">命中 {filteredImages.length} / {images.length} 张</span> : null}
          </div>
        ) : null}

        {images.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#D9DEE6] px-4 py-10 text-center text-[13px] text-[#6B7280]">
            配图库为空，上传或添加第一张图片吧
          </div>
        ) : filteredImages.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#D9DEE6] px-4 py-8 text-center text-[13px] text-[#6B7280]">
            没有符合「{imgKeyword}」的配图，换个关键词或清空筛选
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
            {filteredImages.map((asset) => (
              <AssetImage
                key={asset.id}
                asset={asset}
                onDelete={() => removeImage(asset.id)}
                disabled={role === 'VIEWER'}
                referencedTitles={refsByImage.get(asset.id) ?? []}
              />
            ))}
          </div>
        )}
        <p className="mt-3 text-[11.5px] text-[#9AA3AF]">
          共 {images.length} 张 · 最近添加 {shortDateTime(images[0]?.createdAt)} · 本地上传图片保存在浏览器本地存储，单张已压缩，建议单张不超过约 1.5 MB
        </p>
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
