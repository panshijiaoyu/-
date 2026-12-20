import { build } from 'esbuild'

await build({
  entryPoints: ['.qa/qa_indep_directions.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  jsx: 'automatic',
  loader: { '.css': 'empty' },
  outfile: '.tmp-check/qa_indep_directions.mjs',
  logLevel: 'warning',
  banner: {
    js: "import { createRequire as __cr } from 'node:module';const require = __cr(import.meta.url);",
  },
})
