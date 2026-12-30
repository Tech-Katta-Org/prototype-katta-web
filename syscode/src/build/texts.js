// Why lazy: a reader opens one problem, and the start page needs none of these
const TEXTS = import.meta.glob('./content/*', { query: '?raw', import: 'default' })
export const loadText = (name) => TEXTS[`./content/${name}`]()
