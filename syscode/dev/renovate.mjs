// Why this file: what syscode's build steps share to use renovate's bundle script, so the hook and the safe write exist once
import { renameSync, writeFileSync } from 'node:fs'
import { registerHooks } from 'node:module'

// Why a hook: renovate's bundle script imports Vite at its top, and a clean checkout installs syscode's copy only
registerHooks({
  resolve: (specifier, context, next) =>
    next(specifier, specifier === 'vite' && context.parentURL?.endsWith('/frontend/dev/judge-bundle.mjs') ? { ...context, parentURL: import.meta.url } : context),
})

// Why a dynamic import behind a function: a static one would be resolved before the hook above is in place
export const renovateBundle = () => import('../../frontend/dev/judge-bundle.mjs')

// Why temporary then rename: tests run side by side, and none may import a half-written module
export function put(file, text) {
  const tmp = `${file}.${process.pid}.tmp`
  writeFileSync(tmp, text)
  renameSync(tmp, file)
}
