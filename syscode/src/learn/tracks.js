// Why one list: the row, the router, the page and dev/learn-art.mjs must agree on the tracks. Plain JS, so node can read it.

// Why a short form: a drawing here is only parts and arrows, in the shape the 3D scene takes. `category` picks the shared model of a kind without its own.
const part = (id, component, x, z, category) => ({ id, component, category, pos: [x, 0, z] })
const drawing = (nodes, edges = []) => ({ nodes, groups: [], edges: edges.map(([from, to]) => ({ from, to })) })

export const TRACKS = [
  // about: what is planned, with no date or promise. drawing: parts in the card's colour (red, orange, blue, green), and only system design has arrows, so no two look alike
  {
    slug: 'system-design',
    title: 'Learn System Design',
    about: 'It will explain how the parts of a large system fit together and why each one is there.',
    drawing: drawing([part('a', 'dns', -4.5, 0), part('b', 'cdn', 0, 0), part('c', 'load-balancer', 4.5, 0)], [['a', 'b'], ['b', 'c']]),
  },
  {
    slug: 'aws',
    title: 'Learn AWS',
    about: 'It will explain the main AWS services and when each one is the right choice.',
    drawing: drawing([part('a', 'cache', -1.6, 0.6), part('b', 'cache', 1.4, -0.6)]),
  },
  {
    slug: 'azure',
    title: 'Learn Azure',
    about: 'It will explain the main Azure services and when each one is the right choice.',
    drawing: drawing([part('a', 'function', -1.9, 0.1, 'compute'), part('b', 'server', 1, -0.8)]),
  },
  {
    slug: 'gcp',
    title: 'Learn Google Cloud Platform',
    about: 'It will explain the main Google Cloud services and when each one is the right choice.',
    drawing: drawing([part('a', 'key-value-store', -1.6, 0.6), part('b', 'sql-database', 1.4, -0.6)]),
  },
]

// Why find: a plain object lookup would also answer to names like "constructor" typed into the address
export const trackOf = (slug) => TRACKS.find((track) => track.slug === slug)
