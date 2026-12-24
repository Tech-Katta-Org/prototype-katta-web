// Why: the backend and the editor import renovate's files by the alias only Vite knows, so Node is told the same
import { register } from 'node:module'

register(`data:text/javascript,export const resolve=(s,c,n)=>n(s.startsWith('@renovate/')?new URL(s.slice(10),'${new URL('../../frontend/src/', import.meta.url)}').href:s,c)`)
