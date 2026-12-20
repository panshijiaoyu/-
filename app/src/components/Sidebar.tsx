import { NavLink, useLocation } from 'react-router-dom'
import {
  BarChart3,
  History,
  LayoutDashboard,
  Layers,
  Lightbulb,
  Palette,
  PenLine,
  Radar,
  Send,
  Settings,
  type LucideIcon,
} from 'lucide-react'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const GROUPS: NavGroup[] = [
  {
    label: '工作台',
    items: [{ to: '/', label: '工作台', icon: LayoutDashboard, end: true }],
  },
  {
    label: '内容生产',
    items: [
      { to: '/topics', label: '智能选题', icon: Lightbulb },
      { to: '/compose', label: '内容创作', icon: PenLine },
      { to: '/xhs', label: '小红书工坊', icon: Layers },
      { to: '/materials', label: '素材中心', icon: Palette },
      { to: '/reference', label: '参考情报', icon: Radar },
    ],
  },
  {
    label: '运营',
    items: [
      { to: '/publish', label: '发布管理', icon: Send },
      { to: '/data', label: '数据中心', icon: BarChart3 },
      { to: '/records', label: '记录管理', icon: History },
    ],
  },
  {
    label: '系统',
    items: [{ to: '/settings', label: '系统设置', icon: Settings }],
  },
]

export default function Sidebar() {
  const location = useLocation()
  const isComposeActive = location.pathname.startsWith('/compose')

  return (
    <aside className="flex w-[240px] flex-none flex-col bg-[#16293F] text-white">
      <div className="flex items-center gap-2.5 px-5 pb-5 pt-6">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#C9A063] text-[15px] font-bold text-[#16293F]">
          银
        </div>
        <div className="min-w-0">
          <div className="truncate text-[13.5px] font-semibold leading-tight">银行人考证成长</div>
          <div className="mt-0.5 text-[11px] leading-tight text-white/45">双平台内容运营台</div>
        </div>
      </div>

      <nav className="flex-1 space-y-5 overflow-y-auto px-3 pb-6">
        {GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-3 pb-1.5 text-[11px] font-medium tracking-wide text-white/35">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon
                const composeItem = item.to === '/compose'
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) => {
                      const active = composeItem ? isComposeActive : isActive
                      return [
                        'flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13.5px] transition-colors',
                        active
                          ? 'bg-white/[0.12] font-medium text-white'
                          : 'text-white/65 hover:bg-white/[0.07] hover:text-white',
                      ].join(' ')
                    }}
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mx-3 mb-4 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-3">
        <div className="text-[11px] font-medium text-[#C9A063]">合规前置 · 事实可溯</div>
        <p className="mt-1 text-[11px] leading-relaxed text-white/50">
          每个事实论断绑定权威来源；高危词命中即阻断；AI 辅助生成标识随文发布。
        </p>
      </div>
    </aside>
  )
}
