/**
 * 渲染自检（仅开发期使用）：用 react-dom/server 把每个路由渲染成字符串，
 * 验证页面组件在真实数据下不抛异常。React effects 不会执行，因此不覆盖交互逻辑
 *（交互与状态机逻辑见 scripts/selfcheck.ts）。
 *   npx esbuild scripts/ssrcheck.tsx --bundle --platform=node --format=cjs --loader:.tsx=tsx --outfile=.ssrcheck.cjs --jsx=automatic && node .ssrcheck.cjs
 */
import { renderToString } from 'react-dom/server'
import { MemoryRouter } from 'react-router-dom'
import App from '../src/App'
import { useAppStore } from '../src/store/useAppStore'

const store = useAppStore.getState()
const articleId = store.articles[0].id
const shareToken = store.articles.find((a) => a.shareToken)?.shareToken ?? 'none'

const routes: Array<{ path: string; expect: string[] }> = [
  { path: '/', expect: ['今日 3 条爆款选题推荐', '待办', '最近文章', '双平台数据概览'] },
  { path: '/topics', expect: ['今日爆款主题推荐', '选题池', '选题采纳率'] },
  { path: '/compose', expect: ['选择一篇文章开始创作'] },
  { path: `/compose/${articleId}`, expect: ['结构化正文', '排版风格', '事实核查'] },
  { path: '/materials', expect: ['排版风格库（6 套）', '配图库', '品牌 VI'] },
  { path: '/xhs', expect: ['小红书图文工坊', '联网推荐 · 小红书今日选题', '借鉴：小红书 + 抖音', '文案精细化管理', '图集管理', '3:4 竖版知识卡', '米白底 · 白色圆角分区 · 重点词高亮'] },
  { path: '/reference', expect: ['参考情报使用说明', '二创角度建议'] },
  { path: '/publish', expect: ['待发布', '已排期', '已发布', '发布记录', '导出'] },
  { path: '/data', expect: ['两平台指标口径不同，不可相加', '录入数据', '文章表现排行'] },
  { path: '/records', expect: ['操作流水', '回收站', '按条件清理'] },
  { path: '/settings', expect: ['角色切换', '平台规则配置', '合规词库管理', 'AI 标识设置', '数据管理'] },
  { path: `/share/${shareToken}`, expect: ['只读分享'] },
  { path: '/share/invalid-token', expect: ['分享链接已失效'] },
]

const renderAt = (path: string): string =>
  renderToString(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )

/** 判断某个文案所在的 <button> 是否带 disabled 属性 */
const hasDisabledButton = (html: string, text: string): boolean => {
  const buttons = html.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? []
  return buttons.some((btn) => btn.slice(0, btn.indexOf('>') + 1).includes('disabled') && btn.includes(text))
}

let failed = 0
routes.forEach(({ path, expect }) => {
  try {
    const html = renderToString(
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>,
    )
    const missing = expect.filter((e) => !html.includes(e))
    const ok = missing.length === 0
    if (!ok) failed += 1
    console.log(`${ok ? 'PASS' : 'FAIL'} | ${path} | html=${html.length}${missing.length ? ` | 缺少：${missing.join(' / ')}` : ''}`)
  } catch (err) {
    failed += 1
    console.log(`FAIL | ${path} | 渲染异常：${(err as Error).message}`)
  }
})

console.log(`\n==== 渲染检查 ${routes.length} 个路由，失败 ${failed} 个 ====`)

/* ---------- 角色只读（VIEWER）下的按钮禁用回归（QA P2-03） ---------- */
const check = (name: string, cond: boolean): void => {
  if (!cond) failed += 1
  console.log(`${cond ? 'PASS' : 'FAIL'} | ${name}`)
}

// 说明：SSR 下 zustand 的 useSyncExternalStore 走 getServerSnapshot（固定为初始 state），
// 因此「切换角色后的按钮禁用」无法在 SSR 中验证——那部分由 selfcheck 的源码级断言 +
// store 层 canWrite 守卫覆盖，此处仅验证默认（管理员）渲染正常、写按钮可用。
const adminHome = renderAt('/')
const adminPublish = renderAt('/publish')
check('ADMIN：工作台「采纳并创作」按钮可用', !hasDisabledButton(adminHome, '采纳并创作'))
check('ADMIN：发布管理「立即标记已发布」按钮可用', !hasDisabledButton(adminPublish, '立即标记已发布'))
check('发布管理含导出入口', adminPublish.includes('导出'))
check('工作台含今日推荐选题操作', adminHome.includes('采纳并创作'))

if (failed > 0) process.exit(1)
