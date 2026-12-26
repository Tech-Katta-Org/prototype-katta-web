// Why pure and seeded: a contest has its own picture, the same on every visit and device, with no image files and nothing to load

// Why 5: enough that neighbouring contests look different; the colours themselves are theme tokens (art.css)
export const HUES = 5
export const VIEW = { width: 400, height: 220 }
// Why these steps: an isometric floor of 4 by 3 places, centred in the view
const STEP = { x: 48, y: 26 }
const ORIGIN = { x: 176, y: 52 }

// Why FNV-1a and mulberry32: a few lines, no dependency, and the same numbers in every browser
const hash = (text) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)
const random = (seed) => () => {
  seed = (seed + 0x6d2b79f5) >>> 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const at = (gx, gy) => ({ x: ORIGIN.x + (gx - gy) * STEP.x, y: ORIGIN.y + (gx + gy) * STEP.y })

// Why fixed parts and random places: every city reads as a system (one balancer, servers, stores, a queue) yet differs
const PARTS = ['balancer', 'server', 'server', 'database', 'queue', 'server', 'database']

// Why from the id alone: the same contest must give the same picture on the list and on its page
export function artOf(id) {
  const next = random(hash(id))
  // Why taken from a shrinking list: two parts must never stand on one place
  const free = []
  for (let gx = 0; gx < 4; gx++) for (let gy = 0; gy < 3; gy++) free.push([gx, gy])
  const nodes = PARTS.map((type) => {
    const [gx, gy] = free.splice(Math.floor(next() * free.length), 1)[0]
    return { type, ...at(gx, gy), tall: Math.floor(next() * 3), depth: gx + gy }
  })
  const [balancer, ...rest] = nodes
  const servers = rest.filter((n) => n.type === 'server')
  const stores = rest.filter((n) => n.type !== 'server')
  // Why this wiring: balancer to servers, servers to stores, as in the problems themselves
  const links = [...servers.map((s) => [balancer, s]), ...stores.map((s, i) => [servers[i % servers.length], s])].map(([a, b]) => ({
    x1: a.x,
    y1: a.y,
    x2: b.x,
    y2: b.y,
    // Why a delay per link: packets must not all leave together
    delay: Math.round(next() * 30) / 10,
  }))
  // Why sorted: nearer parts are painted over farther ones
  return { hue: Math.floor(next() * HUES), nodes: nodes.sort((a, b) => a.depth - b.depth), links }
}
