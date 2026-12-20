import { useAppStore } from '../src/store/useAppStore'
import { canBeReady, isQualityGated } from '../src/lib/guards'
import { isQualityGated as g2 } from '../src/lib/quality'

const S = () => useAppStore.getState()
S().setRole('ADMIN')
S().resetAllData()
S().setRole('ADMIN')

const out: string[] = []
const say = (ok: boolean, n: string, d = '') => out.push(`${ok ? 'PASS' : 'FAIL'} | ${n}${d ? ' | ' + d : ''}`)

// 旧文章（无 generation）不受质量门禁影响，仍按旧门禁判定
const legacy = S().articles.filter((a) => a.platform === 'wechat' && !a.generation && a.status === 'READY')
say(legacy.length > 0, '存在无 generation 的既有公众号 READY 文章', `${legacy.length} 篇`)
legacy.forEach((a) => {
  const r = canBeReady(a, S().complianceWords)
  say(!g2(a), `既有稿件 ${a.id} 不在质量门禁范围（不因新增口径被回退）`, `canBeReady=${r.ok} reasons=${r.reasons.join('|').slice(0, 60)}`)
  say(r.quality === undefined, `既有稿件 ${a.id} 不产出质量报告（避免误判）`, `quality=${r.quality ? 'yes' : 'undefined'}`)
})

// 小红书平台限制仍然生效
const xhsReady = S().articles.find((a) => a.platform === 'xhs' && a.aiLabel)
if (xhsReady) {
  const r = canBeReady(xhsReady, S().complianceWords)
  out.push(`  xhs 文章 ${xhsReady.id} status=${xhsReady.status} canBeReady=${r.ok} reasons=${r.reasons.join('|').slice(0, 120)}`)
}
console.log(out.join('\n'))
