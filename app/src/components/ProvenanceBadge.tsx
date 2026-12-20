import type { ReactNode } from 'react'
import { AlertTriangle, Clock, Globe, Image as ImageIcon, Sparkles, Upload, Wand2 } from 'lucide-react'
import type { Provenance } from '../types'

interface Props {
  provenance: Provenance
  /** 联网 / 生成是否降级（断网、兜底） */
  degraded?: boolean
  /** 降级原因（hover 提示与文案） */
  degradedReason?: string
  className?: string
  size?: 'sm' | 'md'
}

interface Badge {
  key: string
  label: string
  tone: string
  icon: ReactNode
  title: string
}

const TONE_OK = 'bg-[#EDF7F1] text-[#1B7A43]'
const TONE_WARN = 'bg-[#FDF8EE] text-[#9A6B18]'
const TONE_MUTED = 'bg-[#F0F2F5] text-[#6B7280]'
const TONE_BLUE = 'bg-[#EAF0FB] text-[#2C4E7A]'

/**
 * 统一降级状态徽标（H-19 / D-15~D-18）。
 * 由 `engine / provider / source / stale` 推导文案，保证任何降级都在 UI 明示，
 * 不让用户误以为拿到的是真实 AI 高质量产物。
 */
export function describeProvenance(p: Provenance, degraded = false, degradedReason?: string): Badge[] {
  const badges: Badge[] = []
  const iconSize = 11

  if (p.engine) {
    if (p.engine === 'llm') {
      badges.push({
        key: 'engine',
        label: p.provider ? `大模型生成 · ${p.provider}` : '大模型生成',
        tone: TONE_OK,
        icon: <Sparkles size={iconSize} />,
        title: '本次内容由真实大模型生成',
      })
    } else if (p.engine === 'manual') {
      badges.push({ key: 'engine', label: '人工撰写', tone: TONE_MUTED, icon: <Wand2 size={iconSize} />, title: '人工撰写内容，非模型生成' })
    } else if (p.engine === 'none') {
      badges.push({
        key: 'engine',
        label: '未配置大模型',
        tone: TONE_WARN,
        icon: <Wand2 size={iconSize} />,
        title: '未配置大模型或写稿失败，不会生成模板稿；请在设置页配置自有 key（FR-73）',
      })
    } else {
      badges.push({
        key: 'engine',
        label: p.engine === 'template' ? '模板池兜底' : '规则引擎生成',
        tone: TONE_WARN,
        icon: <Wand2 size={iconSize} />,
        title: '未使用真实大模型；如需更高质量可在设置页配置自有 key（FR-73）',
      })
    }
  }

  if (p.provider) {
    if (p.provider === 'imagegen-asset') {
      badges.push({
        key: 'provider',
        label: 'AI 场景素材',
        tone: TONE_OK,
        icon: <ImageIcon size={iconSize} />,
        title: '素材库命中的 ImageGen 预生成场景化底图（无文字，文字由渲染层叠加）',
      })
    } else if (p.provider === 'design-svg') {
      badges.push({
        key: 'provider',
        label: '设计渲染图（非 AI 生成）',
        tone: TONE_WARN,
        icon: <ImageIcon size={iconSize} />,
        title: '未命中 AI 素材库，由内置设计渲染器 SVG 兜底',
      })
    } else if (p.provider === 'user-upload') {
      badges.push({
        key: 'provider',
        label: '本地图片（需确认自有/已授权）',
        tone: TONE_WARN,
        icon: <Upload size={iconSize} />,
        title: '本地上传素材：请确认素材自有或已获授权（Q-33）',
      })
    } else if (p.provider !== 'rule-engine') {
      badges.push({
        key: 'provider',
        label: p.provider,
        tone: TONE_BLUE,
        icon: <Globe size={iconSize} />,
        title: '联网检索提供方',
      })
    }
  }

  if (p.source) {
    const map: Record<NonNullable<Provenance['source']>, { label: string; tone: string }> = {
      authority: { label: '权威来源', tone: TONE_OK },
      general: { label: '一般来源', tone: TONE_MUTED },
      unknown: { label: '来源未知', tone: TONE_WARN },
    }
    const meta = map[p.source]
    badges.push({ key: 'source', label: meta.label, tone: meta.tone, icon: <Globe size={iconSize} />, title: `来源可信度：${meta.label}` })
  }

  if (p.stale) {
    badges.push({ key: 'stale', label: '较旧来源', tone: TONE_WARN, icon: <Clock size={iconSize} />, title: '来源发布时间超过时效阈值（默认 365 天）' })
  }

  if (degraded) {
    badges.push({
      key: 'degraded',
      label: '已降级',
      tone: TONE_WARN,
      icon: <AlertTriangle size={iconSize} />,
      title: degradedReason ?? '当前能力已降级（联网失败 / 未配置 key / 兜底渲染），结果不代表真实 AI 产物',
    })
  }

  return badges
}

export default function ProvenanceBadge({ provenance, degraded = false, degradedReason, className = '', size = 'sm' }: Props) {
  const badges = describeProvenance(provenance, degraded, degradedReason)
  if (badges.length === 0) return null
  const sizeCls = size === 'md' ? 'text-[12px]' : 'text-[11px]'
  return (
    <span className={`inline-flex flex-wrap items-center gap-1 ${className}`}>
      {badges.map((b) => (
        <span key={b.key} className={`chip ${sizeCls} ${b.tone}`} title={b.title}>
          {b.icon}
          {b.label}
        </span>
      ))}
    </span>
  )
}
