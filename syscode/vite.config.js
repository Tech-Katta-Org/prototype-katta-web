import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { apiOf } from './src/backend/address.js'
import { BASE } from './src/base.js'
import { SIGN_IN } from './src/flags.js'

// Why a function: the config, the build script and its tests need the same absolute paths from any working directory
const path = (relative) => fileURLToPath(new URL(relative, import.meta.url))

// Why named apart: chunks with hidden tests are fetched only at a Submit, and the budget test must tell them from every other file
const chunkFileNames = (chunk) => (/src\/data\/(lld|judge)-hidden\//.test(chunk.facadeModuleId ?? '') ? 'assets/hidden-[name]-[hash].js' : 'assets/[name]-[hash].js')

export default defineConfig(({ mode }) => ({
  // Why defined even when empty: the build can then drop all account code, and a bad address stops the build
  // and the contests' switch too, so that unset it is a known '' and their code is dropped
  define: {
    'import.meta.env.VITE_API_URL': JSON.stringify(apiOf(SIGN_IN, loadEnv(mode, path('.'), 'VITE_').VITE_API_URL)),
    'import.meta.env.VITE_CONTESTS': JSON.stringify(loadEnv(mode, path('.'), 'VITE_').VITE_CONTESTS ?? ''),
  },
  // the site is served under prototype.katta.cc/p/syscode/, so assets and the router share this one value
  base: BASE,
  plugins: [react()],
  // Why ES: the worker then fetches only the opened problem's texts, not all 69 in one file
  worker: { format: 'es', rollupOptions: { output: { chunkFileNames } } },
  // the only door into renovate's code (31-SYSCODE-PLAN.md section 6); test/imports.test.mjs limits what goes through it
  // Why dedupe: renovate's hooks import react from a folder with no node_modules of its own here (CI installs syscode's only), and two Reacts would break hooks
  resolve: { alias: { '@renovate': path('../frontend/src') }, dedupe: ['react', 'react-dom'] },
  // the manifest lets the budget test find exactly the JavaScript of the first view
  build: { outDir: `dist${BASE.replace(/\/$/, '')}`, emptyOutDir: true, manifest: true, rollupOptions: { output: { chunkFileNames } } },
  // the dev server refuses files outside the project unless they are named, and the reused files live in ../frontend/src
  server: { fs: { allow: [path('.'), path('../frontend/src')] } },
}))
