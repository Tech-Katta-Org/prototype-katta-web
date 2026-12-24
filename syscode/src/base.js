// Why its own file: vite.config.js, the build script, the router and the tests must agree on the path the site is served under
// Merge trial (context 34-SYSCODE-MERGE.md): files and pages are apart, because tech.katta.cc already has an /assets/ folder of its own
export const BASE = '/sys/'
// Why the root: the pages take over tech.katta.cc's own addresses (/problems, /plan, /profile), which are in search engines and bookmarks
export const PAGES = '/'
