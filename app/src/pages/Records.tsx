import { useMemo, useState } from 'react'
import { ChevronDown, Filter, RotateCcw, Trash2 } from 'lucide-react'
import { canWrite, useAppStore } from '../store/useAppStore'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import { parseTime } from '../lib/formatDate'

type TabKey = 'logs' | 'recycle'

interface ConfirmState {
  title: string
  description: string
  detail: string
  confirmText: string
  onConfirm: () => void
}

const RANGES: Array<{ value: string; label: string; days: number }> = [
  { value: 'all', label: '全部时间', days: 0 },
  { value: '7', label: '近 7 天', days: 7 },
  { value: '30', label: '近 30 天', days: 30 },
  { value: '90', label: '近 90 天', days: 90 },
]

export default function Records() {
  const recordLogs = useAppStore((s) => s.recordLogs)
  const recycleBin = useAppStore((s) => s.recycleBin)
  const topics = useAppStore((s) => s.topics)
  const role = useAppStore((s) => s.role)
  const notify = useAppStore((s) => s.notify)
  const deleteLogs = useAppStore((s) => s.deleteLogs)
  const cleanLogsOlderThan = useAppStore((s) => s.cleanLogsOlderThan)
  const cleanIgnoredTopics = useAppStore((s) => s.cleanIgnoredTopics)
  const restoreFromRecycle = useAppStore((s) => s.restoreFromRecycle)
  const purgeFromRecycle = useAppStore((s) => s.purgeFromRecycle)
  const emptyRecycle = useAppStore((s) => s.emptyRecycle)
  const clearAllLogs = useAppStore((s) => s.clearAllLogs)

  const [tab, setTab] = useState<TabKey>('logs')
  const [selected, setSelected] = useState<string[]>([])
  const [typeFilter, setTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [keyword, setKeyword] = useState('')
  const [range, setRange] = useState('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)

  const writable = canWrite(role)

  const types = useMemo(() => Array.from(new Set(recordLogs.map((l) => l.type))), [recordLogs])
  const statuses = useMemo(() => Array.from(new Set(recordLogs.map((l) => l.status))), [recordLogs])

  const filtered = useMemo(() => {
    const rangeDays = RANGES.find((r) => r.value === range)?.days ?? 0
    const list = recordLogs.filter((log) => {
      if (typeFilter !== 'all' && log.type !== typeFilter) return false
      if (statusFilter !== 'all' && log.status !== statusFilter) return false
      if (keyword.trim()) {
        const haystack = `${log.title} ${log.type} ${log.status} ${log.operator}`
        if (!haystack.includes(keyword.trim())) return false
      }
      if (rangeDays > 0) {
        const t = parseTime(log.time)
        if (!t || Date.now() - t > rangeDays * 86400000) return false
      }
      return true
    })
    // 统一按时间倒序（最新在上），与运行期前插新流水的顺序保持一致
    return [...list].sort((a, b) => parseTime(b.time) - parseTime(a.time))
  }, [recordLogs, typeFilter, statusFilter, keyword, range])

  // 回收站与操作流水保持同一排序口径：按删除时间倒序（最新在上）
  const recycleSorted = useMemo(
    () => [...recycleBin].sort((a, b) => parseTime(b.deletedAt) - parseTime(a.deletedAt)),
    [recycleBin],
  )

  const allChecked = filtered.length > 0 && filtered.every((l) => selected.includes(l.id))

  const toggleAll = () => {
    if (allChecked) {
      setSelected((prev) => prev.filter((id) => !filtered.some((l) => l.id === id)))
    } else {
      setSelected((prev) => Array.from(new Set([...prev, ...filtered.map((l) => l.id)])))
    }
  }

  const toggleOne = (id: string) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  /* ---------- 需要二次确认的动作 ---------- */
  const askDeleteSelected = () => {
    if (selected.length === 0) {
      notify('请先勾选要删除的记录', 'warn')
      return
    }
    setConfirm({
      title: '批量删除所选记录',
      description: '删除后可在「回收站」中恢复，恢复会重新写入一条流水。',
      detail: `影响条数：${selected.length} 条（移入回收站）`,
      confirmText: `删除 ${selected.length} 条`,
      onConfirm: () => {
        deleteLogs(selected)
        setSelected([])
      },
    })
  }

  const askClean = (kind: 'old30' | 'ignored' | 'recycle' | 'all') => {
    setMenuOpen(false)
    if (kind === 'old30') {
      const threshold = Date.now() - 30 * 86400000
      const count = recordLogs.filter((l) => parseTime(l.time) > 0 && parseTime(l.time) < threshold).length
      if (count === 0) {
        notify('没有 30 天前的记录可清理', 'info')
        return
      }
      setConfirm({
        title: '清理 30 天前的记录',
        description: '仅清理时间早于 30 天前的流水，其余记录不受影响。',
        detail: `影响条数：${count} 条（移入回收站）`,
        confirmText: `清理 ${count} 条`,
        onConfirm: () => cleanLogsOlderThan(30),
      })
      return
    }
    if (kind === 'ignored') {
      const count = topics.filter((t) => t.status === 'ignored').length
      if (count === 0) {
        notify('没有已忽略的选题', 'info')
        return
      }
      setConfirm({
        title: '清理已忽略选题',
        description: '把状态为「已忽略」的选题从选题池中移除。',
        detail: `影响条数：${count} 条选题`,
        confirmText: `清理 ${count} 条`,
        onConfirm: () => cleanIgnoredTopics(),
      })
      return
    }
    if (kind === 'recycle') {
      if (recycleBin.length === 0) {
        notify('回收站已经是空的', 'info')
        return
      }
      setConfirm({
        title: '清空回收站',
        description: '回收站中的记录将被彻底删除，无法再恢复。',
        detail: `影响条数：${recycleBin.length} 条（彻底删除）`,
        confirmText: '清空回收站',
        onConfirm: () => {
          emptyRecycle()
          setTab('logs')
        },
      })
      return
    }
    if (recordLogs.length === 0) {
      notify('当前没有任何记录', 'info')
      return
    }
    setConfirm({
      title: '清空全部记录',
      description: '所有操作流水将被清空，且不会进入回收站，操作不可撤销。',
      detail: `影响条数：${recordLogs.length} 条（不可恢复）`,
      confirmText: '清空全部',
      onConfirm: () => {
        clearAllLogs()
        setSelected([])
      },
    })
  }

  const askDeleteOne = (id: string, title: string) => {
    setConfirm({
      title: '删除记录',
      description: `确定删除「${title}」这条流水吗？`,
      detail: '影响条数：1 条（移入回收站，可恢复）',
      confirmText: '确认删除',
      onConfirm: () => {
        deleteLogs([id])
        setSelected((prev) => prev.filter((x) => x !== id))
      },
    })
  }

  const askPurge = (id: string, title: string) => {
    setConfirm({
      title: '彻底删除',
      description: `「${title}」将从回收站中彻底移除，无法恢复。`,
      detail: '影响条数：1 条（不可恢复）',
      confirmText: '彻底删除',
      onConfirm: () => purgeFromRecycle([id]),
    })
  }

  const askRestore = (id: string, title: string) => {
    setConfirm({
      title: '恢复记录',
      description: `把「${title}」恢复回流水列表，时间会更新为当前时间。`,
      detail: '影响条数：1 条（恢复）',
      confirmText: '恢复',
      onConfirm: () => restoreFromRecycle([id]),
    })
  }

  return (
    <div className="space-y-5">
      {/* Tabs + 工具条 */}
      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E8EC] px-5 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('logs')}
              className={`tab-btn ${tab === 'logs' ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'}`}
            >
              操作流水（{recordLogs.length}）
            </button>
            <button
              type="button"
              onClick={() => setTab('recycle')}
              className={`tab-btn ${tab === 'recycle' ? 'bg-[#EEF2F8] text-[#1F3A5F]' : 'text-[#6B7280] hover:text-[#1F2933]'}`}
            >
              回收站（{recycleBin.length}）
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!writable} className="btn-danger btn-sm" onClick={askDeleteSelected}>
              <Trash2 size={13} /> 批量删除所选{selected.length > 0 ? `（${selected.length}）` : ''}
            </button>
            <div className="relative">
              <button
                type="button"
                disabled={!writable}
                className="btn-ghost btn-sm"
                onClick={() => setMenuOpen((v) => !v)}
              >
                按条件清理 <ChevronDown size={13} />
              </button>
              {menuOpen ? (
                <div className="fade-in absolute right-0 top-[36px] z-20 w-[210px] rounded-xl border border-[#E6E8EC] bg-white p-1.5 shadow-pop">
                  {[
                    { key: 'old30' as const, label: '清理 30 天前记录' },
                    { key: 'ignored' as const, label: '清理已忽略选题' },
                    { key: 'recycle' as const, label: '清空回收站' },
                    { key: 'all' as const, label: '清空全部记录' },
                  ].map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => askClean(item.key)}
                      className="block w-full rounded-lg px-3 py-2 text-left text-[13px] text-[#1F2933] transition-colors hover:bg-[#FDF3F2] hover:text-[#B42318]"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {tab === 'logs' ? (
          <>
            {/* 筛选 */}
            <div className="flex flex-wrap items-center gap-2 border-b border-[#F0F2F5] bg-[#F9FAFC] px-5 py-3">
              <span className="flex items-center gap-1 text-xs text-[#6B7280]">
                <Filter size={13} /> 筛选
              </span>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="input w-[118px] py-1.5 text-[13px]">
                <option value="all">全部类型</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input w-[118px] py-1.5 text-[13px]">
                <option value="all">全部状态</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              <select value={range} onChange={(e) => setRange(e.target.value)} className="input w-[118px] py-1.5 text-[13px]">
                {RANGES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="关键词（标题 / 操作人）"
                className="input w-[220px] py-1.5 text-[13px]"
              />
              <button
                type="button"
                className="btn-quiet btn-sm"
                onClick={() => {
                  setTypeFilter('all')
                  setStatusFilter('all')
                  setRange('all')
                  setKeyword('')
                }}
              >
                <RotateCcw size={13} /> 重置
              </button>
              <span className="ml-auto text-[12px] text-[#9AA3AF]">
                筛选结果 {filtered.length} 条 / 全部 {recordLogs.length} 条
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px]">
                <thead className="bg-white">
                  <tr className="border-b border-[#E6E8EC]">
                    <th className="th w-[44px]">
                      <input
                        type="checkbox"
                        checked={allChecked}
                        onChange={toggleAll}
                        className="h-3.5 w-3.5 accent-[#1F3A5F]"
                      />
                    </th>
                    <th className="th w-[140px]">时间</th>
                    <th className="th w-[80px]">类型</th>
                    <th className="th">标题</th>
                    <th className="th w-[90px]">状态</th>
                    <th className="th w-[90px]">操作人</th>
                    <th className="th w-[80px] text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr>
                      <td className="td" colSpan={7}>
                        <EmptyState text="没有符合条件的记录" hint="调整筛选条件，或切换回收站查看已删除记录" />
                      </td>
                    </tr>
                  ) : (
                    filtered.map((log) => (
                      <tr key={log.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                        <td className="td">
                          <input
                            type="checkbox"
                            checked={selected.includes(log.id)}
                            onChange={() => toggleOne(log.id)}
                            className="h-3.5 w-3.5 accent-[#1F3A5F]"
                          />
                        </td>
                        <td className="td text-[12.5px] text-[#6B7280]">{log.time}</td>
                        <td className="td">
                          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">{log.type}</span>
                        </td>
                        <td className="td max-w-[420px]">
                          <div className="truncate text-[#1F2933]" title={log.title}>
                            {log.title}
                          </div>
                        </td>
                        <td className="td">
                          <span
                            className={`chip ${
                              log.status === '已完成'
                                ? 'bg-[#EDF7F1] text-[#1B7A43]'
                                : log.status === '待处理'
                                  ? 'bg-[#E8F1FB] text-[#1F5FAF]'
                                  : log.status === '已阻断'
                                    ? 'bg-[#FBEAEA] text-[#B42318]'
                                    : 'bg-[#F0F2F5] text-[#6B7280]'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="td text-[12.5px] text-[#6B7280]">{log.operator}</td>
                        <td className="td text-right">
                          <button
                            type="button"
                            disabled={!writable}
                            onClick={() => askDeleteOne(log.id, log.title)}
                            className="rounded-md p-1.5 text-[#6B7280] hover:bg-[#FDF3F2] hover:text-[#B42318] disabled:opacity-30"
                            title="删除（移入回收站）"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F0F2F5] bg-[#F9FAFC] px-5 py-3">
              <span className="text-[12.5px] text-[#6B7280]">
                回收站中的记录可「恢复」回流水，或「彻底删除」。
              </span>
              <button
                type="button"
                disabled={!writable || recycleBin.length === 0}
                className="btn-danger btn-sm"
                onClick={() => askClean('recycle')}
              >
                <Trash2 size={13} /> 清空回收站
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[880px]">
                <thead className="bg-white">
                  <tr className="border-b border-[#E6E8EC]">
                    <th className="th w-[150px]">删除时间</th>
                    <th className="th w-[80px]">类型</th>
                    <th className="th">标题</th>
                    <th className="th w-[90px]">原状态</th>
                    <th className="th w-[90px]">操作人</th>
                    <th className="th w-[160px] text-right">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {recycleBin.length === 0 ? (
                    <tr>
                      <td className="td" colSpan={6}>
                        <EmptyState text="回收站是空的" hint="在「操作流水」中删除的记录会先进入这里" />
                      </td>
                    </tr>
                  ) : (
                    recycleSorted.map((item) => (
                      <tr key={item.id} className="border-t border-[#F0F2F5] hover:bg-[#FBFCFD]">
                        <td className="td text-[12.5px] text-[#6B7280]">{item.deletedAt}</td>
                        <td className="td">
                          <span className="chip bg-[#F0F2F5] text-[11px] text-[#6B7280]">{item.payload.type}</span>
                        </td>
                        <td className="td max-w-[380px]">
                          <div className="truncate text-[#1F2933]" title={item.payload.title}>
                            {item.payload.title}
                          </div>
                        </td>
                        <td className="td text-[12.5px] text-[#6B7280]">{item.payload.status}</td>
                        <td className="td text-[12.5px] text-[#6B7280]">{item.payload.operator}</td>
                        <td className="td text-right">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              disabled={!writable}
                              className="btn-ghost btn-sm"
                              onClick={() => askRestore(item.id, item.payload.title)}
                            >
                              恢复
                            </button>
                            <button
                              type="button"
                              disabled={!writable}
                              className="btn-danger btn-sm"
                              onClick={() => askPurge(item.id, item.payload.title)}
                            >
                              彻底删除
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.title ?? ''}
        description={confirm?.description}
        detail={confirm?.detail}
        confirmText={confirm?.confirmText ?? '确认'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          confirm?.onConfirm()
          setConfirm(null)
        }}
      />
    </div>
  )
}
