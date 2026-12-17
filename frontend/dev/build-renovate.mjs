// build-renovate: the hosted build (https://prototype.katta.cc/p/renovate/ calling https://renovate-api.katta.cc).
// A script instead of a long shell line so it behaves the same on every machine and in CI.
import { cpSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { bundleJudge } from './judge-bundle.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))

// The two settings that make this the hosted build. Set before Vite reads its config, and overridable only for a local
// check against the harness (VITE_API_BASE=http://localhost:4000 npm run build:renovate), never for the real deploy.
process.env.VITE_BASE = '/p/renovate/'
process.env.VITE_API_BASE = process.env.VITE_API_BASE ?? 'https://renovate-api.katta.cc'
// The dev sign-in must not exist in a hosted build, even if a local .env switches it on.
process.env.VITE_DEV_SIGNIN = ''

// Run's judge core, component data and Pyodide, from the API commit in .api-ref (fails the build when the API checkout is missing, FRONTEND.md 2)
await bundleJudge()

// start clean so a file removed from the app cannot linger in what gets uploaded
rmSync(`${root}/dist`, { recursive: true, force: true })
await build({ root, build: { outDir: 'dist/p/renovate', emptyOutDir: true } })

// The Worker serves dist/ and answers unknown paths under the route with dist/index.html (single-page-application fallback),
// so the page that boots the router must exist at the root of dist/ too. Its asset URLs are absolute (/p/renovate/assets/...).
cpSync(`${root}/dist/p/renovate/index.html`, `${root}/dist/index.html`)
console.log('Built dist/p/renovate/ and copied index.html to dist/index.html')
