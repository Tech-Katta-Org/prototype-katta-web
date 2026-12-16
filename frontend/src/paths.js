// paths: the one place that knows the app may live under a prefix (the hosted build is served at /p/renovate/).
// Pure, with the base as a parameter, so the prefix rules are unit-tested without a browser.

// Vite sets BASE_URL from VITE_BASE ('/' by default). `import.meta.env` does not exist under plain Node (the unit tests), hence the guard.
export const BASE = (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.BASE_URL) || '/'

// an app path ('/problems/x') -> the URL to put in href or history, with the prefix
export const withBase = (path, base = BASE) => base.replace(/\/+$/, '') + (path.startsWith('/') ? path : `/${path}`)

// a browser pathname -> the app path ('/problems/x'), or null when it is outside the prefix (so it shows the 404 page)
export const stripBase = (pathname, base = BASE) => {
  const prefix = base.replace(/\/+$/, '')
  if (prefix === '') return pathname || '/'
  if (pathname === prefix) return '/'
  return pathname.startsWith(`${prefix}/`) ? pathname.slice(prefix.length) : null
}
