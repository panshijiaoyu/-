import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-expect-error 服务端引擎为纯 ESM JS（零依赖），不参与前端类型检查
import { enginePlugin } from './server/engine.mjs'

export default defineConfig({
  // enginePlugin：把 /api/engine/*（联网检索 / 选题 / 写稿 / 配图）与 /generated/* 挂到 dev 与 preview
  plugins: [react(), enginePlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
  preview: {
    host: '127.0.0.1',
    port: 4173,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
})
