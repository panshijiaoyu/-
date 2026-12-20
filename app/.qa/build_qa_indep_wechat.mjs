import { build } from 'esbuild'

await build({
  entryPoints: ['.qa/qa_indep_wechat.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: '.tmp-check/qa_indep_wechat.mjs',
  logLevel: 'warning',
  banner: {
    js: "import { createRequire as __cr } from 'node:module';const require = __cr(import.meta.url);",
  },
})
