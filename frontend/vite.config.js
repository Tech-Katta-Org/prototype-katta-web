import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The API target is an env var so the same config serves the real API (default port 4000) and the harness.
const target = process.env.API_TARGET || 'http://localhost:4000'

// The hosted build lives under a path prefix (/p/renovate/), so every asset URL and the router read this base.
const base = process.env.VITE_BASE || '/'

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    port: 5173,
    // strictPort: the API only accepts writes whose Origin is exactly http://localhost:5173, so a silent move to
    // another port would make every save fail with bad_origin
    strictPort: true,
    // Same-origin calls (/v1/...) keep the session cookie first-party in dev; the browser's Origin header is forwarded as sent.
    proxy: { '/v1': target, '/health': target },
  },
})
