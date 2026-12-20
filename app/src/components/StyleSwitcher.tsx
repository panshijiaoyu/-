import type { StyleTheme } from '../types'

interface Props {
  themes: StyleTheme[]
  value: string
  onChange: (styleId: string) => void
  disabled?: boolean
  className?: string
}

/** 6 套风格横向缩略卡片：点击只换 CSS 变量，正文不动 */
export default function StyleSwitcher({ themes, value, onChange, disabled = false, className = '' }: Props) {
  return (
    <div className={`flex gap-3 overflow-x-auto pb-1 ${className}`}>
      {themes.map((theme) => {
        const active = theme.id === value
        return (
          <button
            key={theme.id}
            type="button"
            disabled={disabled}
            onClick={() => onChange(theme.id)}
            title={`${theme.name}｜${theme.scene}`}
            className={[
              'group flex w-[190px] flex-none flex-col gap-2 rounded-xl border bg-white p-2.5 text-left transition-all',
              active
                ? 'border-[#1F3A5F] shadow-[0_0_0_2px_rgba(31,58,95,0.14)]'
                : 'border-[#E6E8EC] hover:border-[#C6CEDA]',
              disabled ? 'cursor-not-allowed opacity-60' : '',
            ].join(' ')}
          >
            <div className="flex h-8 overflow-hidden rounded-lg">
              {theme.swatch.map((color) => (
                <span key={color} className="flex-1" style={{ background: color }} />
              ))}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-[13px] font-semibold text-[#1F2933]">{theme.name}</span>
                {active ? (
                  <span className="chip bg-[#1F3A5F] px-1.5 text-[10px] leading-4 text-white">当前</span>
                ) : null}
              </div>
              <div className="mt-0.5 truncate text-[11px] text-[#6B7280]" title={theme.scene}>
                {theme.scene}
              </div>
            </div>
          </button>
        )
      })}
    </div>
  )
}
