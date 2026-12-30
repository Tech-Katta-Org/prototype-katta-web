// Why checked at build time: a wrong address would send sign-in cookies in the clear or to a wrong path, so the build stops instead
const LOCAL = ['localhost', '127.0.0.1', '[::1]']

// Why here: with sign-in off, an address given to the build must not bring any account code in, whoever starts the build
export const apiOf = (signIn, value) => (signIn ? apiAddress(value) : '')

// '' means no API. Otherwise the API's origin: https, or http on this computer only.
export function apiAddress(value = '') {
  const text = value.trim()
  if (!text) return ''
  const bad = () => new Error(`VITE_API_URL must be an https origin, or http on localhost, without a path: got "${text}"`)
  let url
  try {
    url = new URL(text)
  } catch {
    throw bad()
  }
  const safe = url.protocol === 'https:' || (url.protocol === 'http:' && LOCAL.includes(url.hostname))
  if (!safe || url.username || url.password || url.search || url.hash || url.pathname !== '/') throw bad()
  return url.origin
}
