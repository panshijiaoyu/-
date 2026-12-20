/**
 * 从「改动前」的打包快照中抽取 exportHtml 模块（原样文本，不做任何改写），
 * 生成 .qa/baseline_exporthtml_pre_mpcopy.mjs 供 QA 回归做「改前 vs 改后」逐字节对比。
 *
 * 快照来源：.tmp-check/qa_indep_listops.mjs（mtime 23:13，早于 exportHtml.ts 的 23:30 改动）
 * 适用范围：escapeHtml → tok → resolveStyleSet → titleDecoHtml → renderBlockInline
 *           → buildAiLabelText → buildWechatHtml（79895..80011 行）
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'

const BUNDLE = '.tmp-check/qa_indep_listops.mjs'
const OUT = '.qa/baseline_exporthtml_pre_mpcopy.mjs'
const START = 79895
const END = 80011

const lines = readFileSync(BUNDLE, 'utf8').split(/\r?\n/)
const slice = lines.slice(START - 1, END)

// 守卫：抽取出来的必须是「改动前」的形态（不含本次新增的函数）
const text = slice.join('\n')
if (text.includes('copyWechatForMp') || text.includes('wechatBodyInner') || text.includes('buildWechatClipboardHtml')) {
  throw new Error('baseline 抽取失败：快照里已包含本次新增函数，说明基线不是改动前版本')
}
if (!text.startsWith('function escapeHtml') || !text.trimEnd().endsWith('}')) {
  throw new Error('baseline 抽取失败：起止行不匹配')
}

const exported = text
  .replace('function escapeHtml(', 'export function escapeHtml(')
  .replace('function resolveStyleSet(', 'export function resolveStyleSet(')
  .replace('function buildAiLabelText(', 'export function buildAiLabelText(')
  .replace('function buildWechatHtml(', 'export function buildWechatHtml(')

writeFileSync(OUT, exported, 'utf8')
console.log(`baseline written: ${OUT}`)
console.log(`lines=${slice.length} chars=${exported.length}`)
console.log(`bundle sha256=${createHash('sha256').update(readFileSync(BUNDLE)).digest('hex').slice(0, 16)}`)
console.log(`baseline sha256=${createHash('sha256').update(exported).digest('hex').slice(0, 16)}`)
