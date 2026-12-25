import { useEffect, useMemo, useState } from 'react'
import { Check, CheckCircle2, Database, Download, Minus, Plus, Search, Shield, Sparkles, Trash2, Upload, Users } from 'lucide-react'
import { ROLE_LABEL, canAdmin, useAppStore } from '../store/useAppStore'
import type { ComplianceWord, Platform, Role } from '../types'
import ConfirmDialog from '../components/ConfirmDialog'
import EnginePanel from '../components/EnginePanel'
import LlmConfigHint from '../components/LlmConfigHint'
import ImageModelPanel from '../components/ImageModelPanel'
import { contentEngine, type EngineStatus } from '../lib/engine'
import PlatformBadge from '../components/PlatformBadge'
import { downloadFile } from '../lib/exportHtml'
import { today } from '../lib/formatDate'

const ROLE_DESC: Record<Role, { label: string; desc: string; tone: string }> = {
  ADMIN: {
    label: '管理员 ADMIN',
    desc: '全部权限：创作 + 发布 + 系统设置（角色、平台规则、合规词库、AI 标识、数据管理）',
    tone: 'border-[#1F3A5F] bg-[#F7F9FC]',
  },
  EDITOR: {
    label: '编辑 EDITOR',
    desc: '可创作、可核查、可发布；不能修改系统设置与平台规则',
    tone: 'border-[#E6E8EC] bg-white',
  },
  VIEWER: {
    label: '查看者 VIEWER',
    desc: '只读：全站写操作（创作 / 删除 / 清理 / 设置）全部禁用',
    tone: 'border-[#E6E8EC] bg-white',
  },
}

const WORD_GROUPS: string[] = ['广告法极限词', '金融禁语', '导流违规', '转化引导', '虚假人设']

/** 角色权限可视化矩阵（与 store 内 canWrite / canAdmin 守卫口径一致） */
const PERMISSION_ROWS: Array<{ label: string; values: Record<Role, boolean> }> = [
  { label: '创作 / 编辑文章、题材与素材', values: { ADMIN: true, EDITOR: true, VIEWER: false } },
  { label: '事实核查 / 合规预检 / 提交人工复核 / 设为可发布', values: { ADMIN: true, EDITOR: true, VIEWER: false } },
  { label: '退回修改 / 转为草稿', values: { ADMIN: true, EDITOR: true, VIEWER: false } },
  { label: '排期 / 标记发布 / 生成分享链接', values: { ADMIN: true, EDITOR: true, VIEWER: false } },
  { label: '删除 / 清空（进回收站）/ 还原', values: { ADMIN: true, EDITOR: true, VIEWER: false } },
  { label: '维护平台规则 / 合规词库 / AI 标识 / 品牌 VI', values: { ADMIN: true, EDITOR: false, VIEWER: false } },
  { label: '导出全部数据（JSON 备份）', values: { ADMIN: true, EDITOR: true, VIEWER: true } },
  { label: '清空全部数据 / 重置为种子数据', values: { ADMIN: true, EDITOR: false, VIEWER: false } },
  { label: '切换角色（演示）', values: { ADMIN: true, EDITOR: true, VIEWER: true } },
]

export default function Settings() {
  const role = useAppStore((s) => s.role)
  const platformRules = useAppStore((s) => s.platformRules)
  const complianceWords = useAppStore((s) => s.complianceWords)
  const aiLabelEnabled = useAppStore((s) => s.aiLabelEnabled)
  const aiLabelTemplate = useAppStore((s) => s.aiLabelTemplate)
  const setRole = useAppStore((s) => s.setRole)
  const updatePlatformRule = useAppStore((s) => s.updatePlatformRule)
  const updatePlatformRuleVerify = useAppStore((s) => s.updatePlatformRuleVerify)
  const addComplianceWord = useAppStore((s) => s.addComplianceWord)
  const importComplianceWords = useAppStore((s) => s.importComplianceWords)
  const removeComplianceWord = useAppStore((s) => s.removeComplianceWord)
  const setAiLabel = useAppStore((s) => s.setAiLabel)
  const exportAllData = useAppStore((s) => s.exportAllData)
  const resetAllData = useAppStore((s) => s.resetAllData)
  const notify = useAppStore((s) => s.notify)

  const admin = canAdmin(role)

  const [newWord, setNewWord] = useState('')
  const [newGroup, setNewGroup] = useState(WORD_GROUPS[0])
  const [newLevel, setNewLevel] = useState<ComplianceWord['level']>('block')
  const [wordKeyword, setWordKeyword] = useState('')
  const [importOpen, setImportOpen] = useState(false)
  const [importText, setImportText] = useState('')
  const [importMsg, setImportMsg] = useState('')
  const [resetConfirm, setResetConfirm] = useState(false)

  const rulesByPlatform = useMemo(() => {
    const map: Record<Platform, typeof platformRules> = { wechat: [], xhs: [] }
    platformRules.forEach((r) => map[r.platform].push(r))
    return map
  }, [platformRules])

  const allGroups = useMemo(() => {
    const extra = Array.from(new Set(complianceWords.map((w) => w.group))).filter((g) => !WORD_GROUPS.includes(g))
    return [...WORD_GROUPS, ...extra]
  }, [complianceWords])

  const wordsByGroup = useMemo(() => {
    const map = new Map<string, ComplianceWord[]>()
    allGroups.forEach((g) => map.set(g, []))
    complianceWords.forEach((w) => {
      const list = map.get(w.group) ?? []
      list.push(w)
      map.set(w.group, list)
    })
    return map
  }, [complianceWords, allGroups])

  const kw = wordKeyword.trim().toLowerCase()
  const matchedWordCount = useMemo(
    () => complianceWords.filter((w) => !kw || w.word.toLowerCase().includes(kw) || w.group.toLowerCase().includes(kw)).length,
    [complianceWords, kw],
  )

  const handleAddWord = () => {
    if (addComplianceWord(newWord, newGroup, newLevel)) setNewWord('')
  }

  const handleExportWords = () => {
    const esc = (v: string): string => `"${String(v ?? '').replace(/"/g, '""')}"`
    const lines = [
      ['词', '分组', '级别'].map(esc).join(','),
      ...complianceWords.map((w) => [w.word, w.group, w.level === 'block' ? 'block' : 'warn'].map(esc).join(',')),
    ]
    downloadFile(`合规词库_${today()}.csv`, `\uFEFF${lines.join('\n')}`, 'text/csv;charset=utf-8')
    notify(`已导出 ${complianceWords.length} 条合规词条（CSV）`, 'success')
  }

  const handleImportWords = () => {
    const lines = importText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith('#'))
    const items = lines
      .map((line) => {
        const cols = line.split(/[,，\t]/).map((c) => c.trim())
        const [word, rawGroup, rawLevel] = cols
        if (/^(词|词汇|word)$/i.test(word ?? '')) return null
        const group = rawGroup || WORD_GROUPS[0]
        const level: ComplianceWord['level'] = /高危|阻断|block/i.test(rawLevel ?? '') ? 'block' : 'warn'
        return { word: word ?? '', group, level }
      })
      .filter((i): i is { word: string; group: string; level: ComplianceWord['level'] } => Boolean(i && i.word))
    if (items.length === 0) {
      setImportMsg('没有解析到有效词条：每行一条，格式「词,分组,级别」，级别填 block（高危阻断）或 warn（提示）')
      return
    }
    const result = importComplianceWords(items)
    setImportMsg(`本次解析 ${items.length} 行：新增 ${result.added} 条，跳过 ${result.skipped} 条（空行、重复或缺少字段）`)
    if (result.added > 0) setImportText('')
  }

  const handleExport = () => {
    downloadFile(
      `wxops-backup-${today().replace(/-/g, '')}.json`,
      exportAllData(),
      'application/json;charset=utf-8',
    )
  }

  return (
    <div className="space-y-5">
      {/* 角色切换 */}
      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <Users size={16} className="text-[#1F3A5F]" />
          <span className="section-title">角色切换（演示）</span>
        </div>
        <p className="mt-1.5 text-[13px] text-[#6B7280]">
          角色保存在全局状态中；切换后全站写操作按角色禁用。角色切换本身始终可用，方便演示时切回管理员。
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
          {(['ADMIN', 'EDITOR', 'VIEWER'] as Role[]).map((r) => {
            const active = role === r
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`rounded-xl border p-4 text-left transition-colors ${ROLE_DESC[r].tone} ${
                  active ? 'shadow-[0_0_0_2px_rgba(31,58,95,0.14)]' : 'hover:border-[#C6CEDA]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[14px] font-semibold text-[#1F2933]">{ROLE_DESC[r].label}</span>
                  {active ? <CheckCircle2 size={16} className="text-[#1F3A5F]" /> : null}
                </div>
                <p className="mt-1.5 text-[12px] leading-relaxed text-[#6B7280]">{ROLE_DESC[r].desc}</p>
              </button>
            )
          })}
        </div>
        <div className="mt-3 text-[12px] text-[#9AA3AF]">当前角色：{ROLE_LABEL[role]}</div>

        {/* 权限可视化矩阵 */}
        <div className="mt-4 overflow-x-auto rounded-xl border border-[#E6E8EC]">
          <table className="w-full min-w-[620px]">
            <thead className="bg-[#F9FAFC]">
              <tr>
                <th className="th">操作权限</th>
                {(['ADMIN', 'EDITOR', 'VIEWER'] as Role[]).map((r) => (
                  <th key={r} className="th w-[120px] text-center">
                    {ROLE_DESC[r].label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSION_ROWS.map((row) => (
                <tr key={row.label} className="border-t border-[#F0F2F5]">
                  <td className="td text-[#1F2933]">{row.label}</td>
                  {(['ADMIN', 'EDITOR', 'VIEWER'] as Role[]).map((r) => (
                    <td key={r} className="td text-center">
                      {row.values[r] ? (
                        <Check size={14} className="mx-auto text-[#1B7A43]" aria-label="允许" />
                      ) : (
                        <Minus size={14} className="mx-auto text-[#C0C7D2]" aria-label="禁止" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 平台规则 */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4">
          <div>
            <div className="flex items-center gap-2">
              <Shield size={16} className="text-[#1F3A5F]" />
              <span className="section-title">平台规则配置</span>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              规则数值用于内容创作的实时校验；每行标注来源与核实状态（未核实按最严口径执行）。
            </p>
          </div>
          {!admin ? <span className="chip bg-[#FDF8EE] text-[11px] text-[#9A6B18]">仅管理员可编辑</span> : null}
        </div>

        {(['xhs', 'wechat'] as Platform[]).map((p) => (
          <div key={p} className="border-t border-[#E6E8EC]">
            <div className="flex items-center gap-2 bg-[#F9FAFC] px-5 py-2.5">
              <PlatformBadge platform={p} />
              <span className="text-[12px] text-[#6B7280]">
                {p === 'xhs' ? '小红书 · 图文笔记限制' : '公众号 · 图文消息限制'}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px]">
                <thead>
                  <tr className="border-b border-[#F0F2F5]">
                    <th className="th w-[170px]">规则</th>
                    <th className="th w-[120px]">数值</th>
                    <th className="th w-[56px]">单位</th>
                    <th className="th">来源</th>
                    <th className="th w-[130px]">核实状态</th>
                    <th className="th">备注</th>
                  </tr>
                </thead>
                <tbody>
                  {rulesByPlatform[p].map((rule) => (
                    <tr key={rule.key} className="border-t border-[#F7F8FA]">
                      <td className="td text-[#1F2933]">{rule.label}</td>
                      <td className="td">
                        <input
                          value={rule.value}
                          disabled={!admin}
                          onChange={(e) => updatePlatformRule(rule.key, e.target.value)}
                          className="input w-[92px] py-1 text-[13px] disabled:bg-[#F9FAFC]"
                        />
                      </td>
                      <td className="td text-[12.5px] text-[#6B7280]">{rule.unit || '—'}</td>
                      <td className="td text-[12px] text-[#6B7280]">{rule.source}</td>
                      <td className="td">
                        <button
                          type="button"
                          disabled={!admin}
                          onClick={() =>
                            updatePlatformRuleVerify(rule.key, rule.verifyStatus === 'verified' ? 'pending' : 'verified')
                          }
                          className={`chip ${
                            rule.verifyStatus === 'verified'
                              ? 'bg-[#EDF7F1] text-[#1B7A43]'
                              : 'bg-[#FDF8EE] text-[#9A6B18]'
                          } disabled:cursor-not-allowed`}
                          title="点击切换核实状态"
                        >
                          {rule.verifyStatus === 'verified' ? '已核实' : '待核实 · 按最严'}
                        </button>
                      </td>
                      <td className="td text-[12px] text-[#9AA3AF]">{rule.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      {/* 合规词库 */}
      <section className="card card-pad">
        <div className="flex flex-wrap items-center gap-2">
          <Shield size={16} className="text-[#1F3A5F]" />
          <span className="section-title">合规词库管理</span>
          <span className="text-[11.5px] text-[#9AA3AF]">
            共 {complianceWords.length} 条{kw ? ` · 匹配 ${matchedWordCount} 条` : ''}
          </span>
        </div>
        <p className="mt-1.5 text-[13px] text-[#6B7280]">
          高危词（block）命中即硬阻断；提示词（warn）命中只提示。词库在「内容创作 · 合规预检」中生效。词条增删与批量导入都会写入操作流水（记录管理可查）。
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[#9AA3AF]" />
            <input
              value={wordKeyword}
              onChange={(e) => setWordKeyword(e.target.value)}
              placeholder="搜索词条或分组"
              className="input w-[200px] py-1.5 pl-7 text-[13px]"
            />
          </div>
          <button type="button" className="btn-ghost btn-sm" onClick={handleExportWords} disabled={complianceWords.length === 0}>
            <Download size={13} /> 导出词库 CSV
          </button>
          <button
            type="button"
            className="btn-ghost btn-sm"
            onClick={() => {
              setImportOpen((v) => !v)
              setImportMsg('')
            }}
            disabled={!admin}
            title={admin ? '批量粘贴导入词条' : '仅管理员可导入'}
          >
            <Upload size={13} /> {importOpen ? '收起批量导入' : '批量导入'}
          </button>
        </div>

        {importOpen ? (
          <div className="mt-3 rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3">
            <div className="text-[12px] font-medium text-[#1F2933]">批量导入词条</div>
            <p className="mt-1 text-[11.5px] leading-relaxed text-[#6B7280]">
              每行一条，格式：<code className="text-[#1F3A5F]">词,分组,级别</code>。级别填 <code>block</code>（高危阻断）或 <code>warn</code>（提示），
              分组可用：{WORD_GROUPS.join(' / ')}；重复或缺少词的条目自动跳过。
            </p>
            <textarea
              value={importText}
              disabled={!admin}
              onChange={(e) => setImportText(e.target.value)}
              rows={5}
              placeholder={'稳赚不赔,广告法极限词,block\n保本保息,金融禁语,block\n加我微信,导流违规,warn'}
              className="textarea mt-2 font-mono text-[12px]"
            />
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button type="button" className="btn-primary btn-sm" onClick={handleImportWords} disabled={!admin || !importText.trim()}>
                <Plus size={14} /> 解析并导入
              </button>
              <button
                type="button"
                className="btn-quiet btn-sm"
                onClick={() => {
                  setImportText(`稳赚不赔,${WORD_GROUPS[0]},block\n加我微信,导流违规,warn`)
                  setImportMsg('')
                }}
                disabled={!admin}
              >
                填入示例
              </button>
              {importMsg ? <span className="text-[12px] text-[#3A4655]">{importMsg}</span> : null}
            </div>
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-3">
          <input
            value={newWord}
            disabled={!admin}
            onChange={(e) => setNewWord(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                handleAddWord()
              }
            }}
            placeholder="新增词条，如：稳赚"
            className="input w-[200px] py-1.5 text-[13px]"
          />
          <select
            value={newGroup}
            disabled={!admin}
            onChange={(e) => setNewGroup(e.target.value)}
            className="input w-[150px] py-1.5 text-[13px]"
          >
            {WORD_GROUPS.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
          <select
            value={newLevel}
            disabled={!admin}
            onChange={(e) => setNewLevel(e.target.value as ComplianceWord['level'])}
            className="input w-[120px] py-1.5 text-[13px]"
          >
            <option value="block">高危 · 阻断</option>
            <option value="warn">提示</option>
          </select>
          <button type="button" disabled={!admin} className="btn-primary btn-sm" onClick={handleAddWord}>
            <Plus size={14} /> 添加词条
          </button>
          {!admin ? <span className="text-[12px] text-[#9A6B18]">仅管理员可维护词库</span> : null}
        </div>

        {kw && matchedWordCount === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-[#D9DEE6] px-4 py-6 text-center text-[12.5px] text-[#6B7280]">
            没有匹配「{wordKeyword}」的词条
          </div>
        ) : null}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {allGroups.map((group) => {
            const list = (wordsByGroup.get(group) ?? []).filter(
              (w) => !kw || w.word.toLowerCase().includes(kw) || group.toLowerCase().includes(kw),
            )
            if (kw && list.length === 0) return null
            return (
              <div key={group} className="rounded-xl border border-[#E6E8EC] p-4">
                <div className="flex items-center justify-between">
                  <div className="text-[13.5px] font-semibold text-[#1F2933]">{group}</div>
                  <span className="text-[11.5px] text-[#9AA3AF]">{list.length} 条</span>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {list.length === 0 ? (
                    <span className="text-[12px] text-[#9AA3AF]">暂无词条</span>
                  ) : (
                    list.map((w) => (
                      <span
                        key={`${w.group}-${w.word}`}
                        className={`chip border ${
                          w.level === 'block'
                            ? 'border-[#F3C6C2] bg-[#FDF3F2] text-[#B42318]'
                            : 'border-[#F0DDB4] bg-[#FDF8EE] text-[#9A6B18]'
                        }`}
                      >
                        {w.word}
                        <button
                          type="button"
                          disabled={!admin}
                          onClick={() => removeComplianceWord(w.word, w.group)}
                          className="opacity-50 hover:opacity-100 disabled:opacity-20"
                          title="删除词条"
                        >
                          <Trash2 size={11} />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* AI 标识 */}
      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-[#C9A063]" />
          <span className="section-title">AI 标识设置</span>
        </div>
        <p className="mt-1.5 text-[13px] text-[#6B7280]">
          标识文案支持变量：<code className="text-[#1F3A5F]">{'{state}'}</code> 会替换为「已经过人工复核 / 尚未完成人工复核」，
          <code className="text-[#1F3A5F]">{'{status}'}</code> 会替换为「已通过人工复核 / 待复核」。
        </p>

        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#1F2933]">
              <input
                type="checkbox"
                checked={aiLabelEnabled}
                disabled={!admin}
                onChange={(e) => setAiLabel(e.target.checked)}
                className="h-4 w-4 accent-[#1F3A5F]"
              />
              新建文章默认开启 AI 辅助生成标识
            </label>
            <div>
              <label className="label">文案模板</label>
              <input
                value={aiLabelTemplate}
                disabled={!admin}
                onChange={(e) => setAiLabel(aiLabelEnabled, e.target.value)}
                className="input"
              />
            </div>
            {!admin ? <p className="text-[11.5px] text-[#9AA3AF]">仅管理员可修改</p> : null}
          </div>

          <div className="rounded-xl border border-[#E6E8EC] bg-[#F9FAFC] p-4">
            <div className="text-[12px] text-[#9AA3AF]">文案预览</div>
            <div className="mt-2 space-y-2 text-[12.5px] leading-relaxed text-[#3A4655]">
              <div className="rounded-lg bg-white px-3 py-2">
                <span className="text-[11px] text-[#9AA3AF]">已人工复核：</span>
                <br />
                {aiLabelTemplate.replace(/\{state\}/g, '已经过人工复核').replace(/\{status\}/g, '已通过人工复核')}
              </div>
              <div className="rounded-lg bg-white px-3 py-2">
                <span className="text-[11px] text-[#9AA3AF]">未完成复核：</span>
                <br />
                {aiLabelTemplate.replace(/\{state\}/g, '尚未完成人工复核').replace(/\{status\}/g, '待复核')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 内容引擎 */}
      <EnginePanel />

      {/* 大模型双轨配置引导（FR-73）：只展示非敏感元数据 + .env.local 模板 */}
      <LlmConfigPanel />

      {/* 图像生成模型配置（生图 API，写回 app/.env.local 并热生效；未配置用设计渲染器 SVG） */}
      <ImageModelPanel />

      {/* 数据管理 */}
      <section className="card card-pad">
        <div className="flex items-center gap-2">
          <Database size={16} className="text-[#1F3A5F]" />
          <span className="section-title">数据管理</span>
        </div>
        <p className="mt-1.5 text-[13px] text-[#6B7280]">
          数据保存在浏览器本地（storage key：wxops:v1）。导出为 JSON 可用于备份或迁移到云端存储。
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={handleExport}>
            <Download size={15} /> 导出全部数据（JSON）
          </button>
          <button type="button" className="btn-danger" disabled={!admin} onClick={() => setResetConfirm(true)}>
            <Trash2 size={15} /> 清空全部数据
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={resetConfirm}
        title="清空全部数据"
        description="所有文章、选题、参考、发布记录、数据指标与流水都会被清空，并重置为初始种子数据。"
        detail="影响范围：全部数据（不可恢复）。建议先导出 JSON 备份。"
        confirmText="确认清空"
        onCancel={() => setResetConfirm(false)}
        onConfirm={() => {
          resetAllData()
          setResetConfirm(false)
        }}
      />
    </div>
  )
}


/**
 * 大模型配置元数据面板（FR-73）：
 * 读取引擎 status 的自检结果，把**非敏感**元数据写入 llm_config_v1（key 永不入库）。
 */
function LlmConfigPanel() {
  const llmConfig = useAppStore((s) => s.llmConfig)
  const setLlmMeta = useAppStore((s) => s.setLlmMeta)
  const [status, setStatus] = useState<EngineStatus | null>(null)

  useEffect(() => {
    let alive = true
    contentEngine.status().then((s) => {
      if (!alive) return
      setStatus(s)
      setLlmMeta(s)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <LlmConfigHint status={status} config={llmConfig} onChanged={(next) => { setStatus(next); setLlmMeta(next) }} />
}
