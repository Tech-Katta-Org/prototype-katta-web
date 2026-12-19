import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import figManifest from './figs-manifest.js'

// The API target is an env var so the same config serves the real API (default port 4000) and the harness.
const target = process.env.API_TARGET || 'http://localhost:4000'

// The hosted build lives under a path prefix (/p/renovate/), so every asset URL and the router read this base.
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  // figManifest: which module draws which article figure, read from the modules themselves, so the article page loads only the module its figures are in
  plugins: [react(), figManifest(fileURLToPath(new URL('./src/figs', import.meta.url)))],
  // The judge worker imports the judge core and a JSON file and loads Pyodide with a runtime import(), which the default worker format (a single classic script) cannot hold.
  worker: { format: 'es' },
  // The 3D engine chunk (three.js, about 140 KB gzipped) is over the default 500 KB warning on purpose: it loads only when a scene needs it
  // (FRONTEND.md 10), so the warning would be noise on every build. The first-view budget (150 KB gzipped) is what matters and is checked by the size line.
  // license: the build lists the licence of every bundled package (Monaco's MIT notice among them) in licenses.md, because minifying removes the comments
  // they sit in; a visible file name, not Vite's hidden .vite/ one, so the host serves it with the site
  build: { chunkSizeWarningLimit: 600, license: { fileName: 'licenses.md' } },
  server: {
    port: 5173,
    // strictPort: the API only accepts writes whose Origin is exactly http://localhost:5173, so a silent move to
    // another port would make every save fail with bad_origin
    strictPort: true,
    // Same-origin calls (/v1/...) keep the session cookie first-party in dev; the browser's Origin header is forwarded as sent.
    proxy: { '/v1': target, '/health': target },
  },
})
