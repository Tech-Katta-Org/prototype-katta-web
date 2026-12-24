// Why lazy and by slug: only LLD mode needs a problem's code data, and only for the problem on screen
export const loadLld = (slug) => import('../data/lld.js').then(({ LLD }) => LLD[slug]()).then((module) => module.default)
