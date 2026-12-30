// Why its own file: vite.config.js, the build script, the router and the tests must agree on the path the site is served under.
// The files lie under this path at every address
export const BASE = '/p/syscode/'

// Why by host: one build serves the site's own domain, where pages have short addresses, and the old address, where shared links and
// readers' browser-saved work stay (owner, 2026-12-30)
export const pageBase = (host) => (host === 'syscode.katta.cc' ? '/' : BASE)
// no location in Node (the tests and the build)
export const HOME = pageBase(globalThis.location?.hostname)
