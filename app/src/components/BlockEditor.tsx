import { useEffect, useRef, useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2, X } from 'lucide-react'
import type { Block, BlockType } from '../types'
import { createBlock, blockTypeLabel } from '../store/useAppStore'

interface AutoTextareaProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  disabled?: boolean
  className?: string
  rows?: number
}

/** 高度自适应的 textarea（内容多少都能完整显示） */
export function AutoTextarea({ value, onChange, placeholder, disabled, className = '', rows = 1 }: AutoTextareaProps) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, 34)}px`
  }, [value])

  return (
    <textarea
      ref={ref}
      rows={rows}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`auto-grow w-full rounded-lg border border-transparent bg-transparent px-1 py-1 text-sm leading-relaxed text-[#1F2933] outline-none transition-colors placeholder:text-slate-400 hover:border-[#EDEFF3] focus:border-[#1F3A5F] focus:bg-white disabled:cursor-not-allowed ${className}`}
    />
  )
}

const ALL_TYPES: BlockType[] = ['paragraph', 'heading', 'quote', 'list', 'image', 'callout', 'divider']

interface Props {
  blocks: Block[]
  onChange: (blocks: Block[]) => void
  disabled?: boolean
}

export default function BlockEditor({ blocks, onChange, disabled = false }: Props) {
  const [menuOpen, setMenuOpen] = useState(false)

  const update = (id: string, patch: Partial<Block>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)))
  }

  const move = (index: number, dir: -1 | 1) => {
    const target = index + dir
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    const tmp = next[index]
    next[index] = next[target]
    next[target] = tmp
    onChange(next)
  }

  const remove = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id))
  }

  const add = (type: BlockType) => {
    onChange([...blocks, createBlock(type)])
    setMenuOpen(false)
  }

  const updateListItem = (block: Block, idx: number, value: string) => {
    const items = [...(block.items ?? [])]
    items[idx] = value
    update(block.id, { items })
  }

  const addListItem = (block: Block) => {
    update(block.id, { items: [...(block.items ?? []), ''] })
  }

  const removeListItem = (block: Block, idx: number) => {
    const items = (block.items ?? []).filter((_, i) => i !== idx)
    update(block.id, { items })
  }

  return (
    <div className="space-y-2.5">
      {blocks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#D9DEE6] px-4 py-8 text-center text-[13px] text-[#6B7280]">
          正文还是空的，点击下方「添加块」开始写作
        </div>
      ) : null}

      {blocks.map((block, index) => (
        <div
          key={block.id}
          className="group rounded-xl border border-[#E6E8EC] bg-white px-3 py-2.5 transition-colors hover:border-[#C6CEDA]"
        >
          <div className="mb-1.5 flex items-center justify-between">
            <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">
              {index + 1}. {blockTypeLabel(block.type)}
            </span>
            <div className="flex items-center gap-0.5 opacity-60 transition-opacity group-hover:opacity-100">
              <button
                type="button"
                disabled={disabled || index === 0}
                onClick={() => move(index, -1)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F0F2F5] hover:text-[#1F3A5F] disabled:opacity-30"
                title="上移"
              >
                <ChevronUp size={14} />
              </button>
              <button
                type="button"
                disabled={disabled || index === blocks.length - 1}
                onClick={() => move(index, 1)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#F0F2F5] hover:text-[#1F3A5F] disabled:opacity-30"
                title="下移"
              >
                <ChevronDown size={14} />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={() => remove(block.id)}
                className="rounded-md p-1 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-30"
                title="删除该块"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          {block.type === 'heading' ? (
            <AutoTextarea
              value={block.text ?? ''}
              disabled={disabled}
              onChange={(text) => update(block.id, { text })}
              placeholder="小标题（对应正文里的二级标题）"
              className="text-[15px] font-semibold text-[#1F3A5F]"
            />
          ) : null}

          {block.type === 'paragraph' ? (
            <AutoTextarea
              value={block.text ?? ''}
              disabled={disabled}
              onChange={(text) => update(block.id, { text })}
              placeholder="正文段落。事实性论断请写 [src:1] 锚点，并在右侧「事实核查」里绑定权威来源"
            />
          ) : null}

          {block.type === 'quote' ? (
            <div className="border-l-[3px] border-[#C9A063] pl-2">
              <AutoTextarea
                value={block.text ?? ''}
                disabled={disabled}
                onChange={(text) => update(block.id, { text })}
                placeholder="引用 / 观点金句"
                className="italic text-[#3A4655]"
              />
            </div>
          ) : null}

          {block.type === 'callout' ? (
            <div className="rounded-lg bg-[#FBF5EA] px-2 py-1">
              <AutoTextarea
                value={block.text ?? ''}
                disabled={disabled}
                onChange={(text) => update(block.id, { text })}
                placeholder="提示卡内容（如：报考条件以官方公告为准）"
              />
            </div>
          ) : null}

          {block.type === 'list' ? (
            <div className="space-y-1">
              {(block.items ?? []).map((item, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <span className="mt-2 h-1.5 w-1.5 flex-none rounded-full bg-[#C9A063]" />
                  <input
                    value={item}
                    disabled={disabled}
                    onChange={(e) => updateListItem(block, i, e.target.value)}
                    placeholder={`要点 ${i + 1}`}
                    className="flex-1 rounded-lg border border-transparent px-1 py-1 text-sm text-[#1F2933] outline-none hover:border-[#EDEFF3] focus:border-[#1F3A5F] focus:bg-white disabled:cursor-not-allowed"
                  />
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => removeListItem(block, i)}
                    className="rounded-md p-1 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-30"
                    title="删除该要点"
                  >
                    <X size={13} />
                  </button>
                </div>
              ))}
              <button
                type="button"
                disabled={disabled}
                onClick={() => addListItem(block)}
                className="btn-quiet btn-sm mt-0.5"
              >
                <Plus size={13} /> 添加要点
              </button>
            </div>
          ) : null}

          {block.type === 'image' ? (
            <div className="space-y-1.5">
              <input
                value={block.imageUrl ?? ''}
                disabled={disabled}
                onChange={(e) => update(block.id, { imageUrl: e.target.value })}
                placeholder="图片地址（https://…），留空则渲染为占位框"
                className="w-full rounded-lg border border-[#E6E8EC] px-2 py-1.5 text-[12.5px] outline-none focus:border-[#1F3A5F] disabled:cursor-not-allowed"
              />
              <input
                value={block.caption ?? ''}
                disabled={disabled}
                onChange={(e) => update(block.id, { caption: e.target.value })}
                placeholder="图注（可选）"
                className="w-full rounded-lg border border-[#E6E8EC] px-2 py-1.5 text-[12.5px] outline-none focus:border-[#1F3A5F] disabled:cursor-not-allowed"
              />
            </div>
          ) : null}

          {block.type === 'divider' ? (
            <div className="py-1">
              <div className="border-t border-dashed border-[#D9DEE6]" />
              <div className="mt-1 text-[11px] text-[#9AA3AF]">分割线（样式由排版风格决定：实线 / 虚线 / 双线 / 细金线）</div>
            </div>
          ) : null}
        </div>
      ))}

      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setMenuOpen((v) => !v)}
          className="btn-ghost w-full border-dashed py-2"
        >
          <Plus size={15} /> 添加块
        </button>
        {menuOpen ? (
          <div className="fade-in absolute bottom-[46px] left-0 z-20 w-full rounded-xl border border-[#E6E8EC] bg-white p-2 shadow-pop">
            <div className="grid grid-cols-2 gap-1.5">
              {ALL_TYPES.map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => add(type)}
                  className="rounded-lg px-3 py-2 text-left text-[13px] text-[#1F2933] transition-colors hover:bg-[#EEF2F8] hover:text-[#1F3A5F]"
                >
                  {blockTypeLabel(type)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}
