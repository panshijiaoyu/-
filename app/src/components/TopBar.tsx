import { useLocation } from 'react-router-dom'
import { HardDrive, ShieldAlert, UserRound } from 'lucide-react'
import { ROLE_LABEL, useAppStore } from '../store/useAppStore'
import { storageBackendName } from '../lib/storage'
import { today, weekdayCN } from '../lib/formatDate'

const TITLES: Array<{ prefix: string; title: string; desc: string }> = [
  { prefix: '/', title: '工作台', desc: '今日选题、待办与双平台数据概览' },
  { prefix: '/topics', title: '智能选题', desc: '每日 3 条爆款选题推荐与选题池管理' },
  { prefix: '/compose', title: '内容创作', desc: '结构化编辑器 · 自动写稿 · 风格切换 · 事实核查 · 合规预检' },
  { prefix: '/xhs', title: '小红书工坊', desc: '联网选题 · 自动笔记 · 3:4 场景配图 · 图集精细化管理 · 导出人工发布' },
  { prefix: '/materials', title: '素材中心', desc: '排版风格库、配图库与品牌 VI' },
  { prefix: '/reference', title: '参考情报', desc: '双平台爆款样本，仅参考角度与结构' },
  { prefix: '/publish', title: '发布管理', desc: '待发布 / 已排期 / 已发布' },
  { prefix: '/data', title: '数据中心', desc: '双平台指标分栏统计，不可相加' },
  { prefix: '/records', title: '记录管理', desc: '操作流水、回收站与批量清理' },
  { prefix: '/settings', title: '系统设置', desc: '角色权限、平台规则、合规词库与 AI 标识' },
]

function resolveTitle(pathname: string): { title: string; desc: string } {
  if (pathname === '/') return TITLES[0]
  const found = TITLES.filter((t) => t.prefix !== '/').find((t) => pathname.startsWith(t.prefix))
  return found ?? { title: '页面', desc: '' }
}

export default function TopBar() {
  const { pathname } = useLocation()
  const role = useAppStore((s) => s.role)
  const { title, desc } = resolveTitle(pathname)

  return (
    <header className="flex h-[64px] flex-none items-center justify-between border-b border-[#E6E8EC] bg-white px-7">
      <div className="min-w-0">
        <h1 className="text-[16px] font-semibold leading-tight text-[#1F2933]">{title}</h1>
        <p className="mt-0.5 truncate text-xs text-[#6B7280]">{desc}</p>
      </div>

      <div className="flex flex-none items-center gap-2.5">
        <span className="chip bg-[#F0F2F5] text-[#6B7280]">
          <HardDrive size={12} /> {storageBackendName()}
        </span>
        <span className="chip bg-[#EEF2F8] text-[#1F3A5F]">
          <UserRound size={12} /> {ROLE_LABEL[role]}
        </span>
        {role === 'VIEWER' ? (
          <span className="chip bg-[#FBEAEA] text-[#B42318]">
            <ShieldAlert size={12} /> 只读模式
          </span>
        ) : null}
        <span className="hidden text-xs text-[#6B7280] xl:inline">
          {today()} {weekdayCN()}
        </span>
      </div>
    </header>
  )
}
