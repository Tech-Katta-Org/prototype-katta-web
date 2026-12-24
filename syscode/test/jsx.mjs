// Why: Node cannot read JSX or CSS imports; vite's own transform is used, so a component is tested as the build compiles it
import { register } from 'node:module'

const hooks = `
import { readFile } from 'node:fs/promises'
import { transformWithOxc } from '${import.meta.resolve('vite')}'
export async function load(url, context, next) {
  if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true }
  if (!url.endsWith('.jsx')) return next(url, context)
  const { code } = await transformWithOxc(await readFile(new URL(url), 'utf8'), new URL(url).pathname, { lang: 'jsx', jsx: { runtime: 'automatic' } })
  return { format: 'module', source: code, shortCircuit: true }
}`
register(`data:text/javascript,${encodeURIComponent(hooks)}`)
