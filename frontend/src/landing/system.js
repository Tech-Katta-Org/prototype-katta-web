// system: the data behind the landing story (FRONTEND.md 3.3): the one order system the two problems use, the four steps that tell it, and what a
// tapped part says. Pure data and small pure helpers, so a test can check that every id a step mentions exists and the story cannot silently
// point at a part that was renamed.

// A part of the 3D system: kind picks the model and the colour (world/palette.js), x and z are floor positions in world units.
const P = (kind, x, z, name, extra = {}) => ({ kind, x, z, name, ...extra })

// Order servers share one row, so the load balancer fans out to them; their z positions are even so the lines do not overlap.
const SERVER_Z = [-2.1, 0, 2.1]

// The order system: phones, load balancer, order servers, the order_events topic, the notifier and the orders database (the flow of
// problem 1), plus the menu service whose reads a cache takes over (the flow of problem 2). `withCache` is false in the opening so the cache
// can rise out of the floor in step 1 instead of being there from the start.
export const buildSystem = ({ withCache = true } = {}) => {
  const parts = {
    phones: P('laptop', -3.6, 0, 'Phones'),
    lb: P('lb', 0, 0, 'Load balancer'),
    topic: P('kafka', 9.4, 0, 'order_events', { partitions: 3 }),
    notifier: P('consumer', 14.2, 0, 'Notifier'),
    orders_db: P('db', 18.2, 0, 'orders_db'),
    menu: P('server', 3.6, 5.4, 'Menu service'),
  }
  const paths = { 'phones-lb': ['phones', 'lb'], 'lb-menu': ['lb', 'menu'], 'topic-notifier': ['topic', 'notifier'], 'notifier-db': ['notifier', 'orders_db'] }
  SERVER_Z.forEach((z, i) => {
    parts[`o${i}`] = P('server', 3.6, z, 'Order server')
    paths[`lb-o${i}`] = ['lb', `o${i}`]
    paths[`o${i}-topic`] = [`o${i}`, 'topic']
  })
  if (withCache) {
    parts.cache = P('cache', 11.2, 5.4, 'Cache')
    paths['menu-cache'] = ['menu', 'cache']
    paths['cache-db'] = ['cache', 'orders_db']
  } else {
    // before the cache exists the menu service reads the database directly: that is the load the cache will take
    paths['menu-db'] = ['menu', 'orders_db']
  }
  return { parts, paths }
}

export const OPENING = buildSystem({ withCache: false })
export const FULL = buildSystem({ withCache: true })

// Every id of a list as one status, for building a step's state without repeating ids.
const all = (ids, status) => Object.fromEntries(ids.map((id) => [id, status]))
const SERVERS = ['o0', 'o1', 'o2']

// The four steps (the opening and three chapters). `cam` is read by story.js: hold = one shot per chapter, t/dist/az/el = where the camera
// looks from, side = the words sit beside the scene, phoneZoom/phoneSy = the phone's own framing. `state` is what world.setState takes.
// Labels are [value, tone, name]: an empty value shows the part's own name (a plain label), a question in `name` is an interviewer's question pinned to its part.
export const STEPS = [
  {
    system: OPENING,
    cam: { side: false, cx: 0.66, sy: 0.56, zoom: 1.2, el: 30, phoneSy: 0.8, phoneZoom: 1.25 },
    state: { labels: { phones: [''], lb: [''], topic: [''], notifier: [''], orders_db: [''] }, speed: 0.7 }, // neutral colours: the opening is a picture, not a status
  },
  {
    // learn: the database fills up with reads and the cache rises to take them
    system: FULL,
    cam: { hold: true, t: [13.5, 2.5], dist: 40, az: 28, el: 28, phoneZoom: 1.3, phoneSy: 0.34 },
    state: {
      parts: { ...all(['phones', 'lb', ...SERVERS, 'topic', 'notifier'], 'ok'), menu: 'ok', cache: 'ok', orders_db: 'warn' },
      labels: { orders_db: ['reads pile up', 'warn'], cache: ['takes the reads', 'ok'] },
      speed: 1.2,
    },
  },
  {
    // design: the camera turns to the topic and the notifier, where most interview questions are
    system: FULL,
    cam: { hold: true, t: [12.5, 1], dist: 36, az: 62, el: 32, phoneZoom: 1.3, phoneSy: 0.34 },
    state: {
      parts: all(['phones', 'lb', 'menu', 'cache', ...SERVERS, 'topic', 'notifier', 'orders_db'], 'ok'),
      labels: { o1: ['', '', 'What if an order is sent twice?'], topic: ['', '', 'Why a topic, not a direct call?'], notifier: ['', '', 'What if the notifier is down?'] },
      speed: 1,
    },
  },
  {
    // solve: a heavier evening; the stress test finds the breaking point, one part going red
    system: FULL,
    cam: { hold: true, t: [10.5, 1.5], dist: 62, az: 38, el: 50, phoneZoom: 1.2, phoneSy: 0.34 },
    state: {
      parts: { ...all(['phones', 'lb', 'menu', 'cache', ...SERVERS, 'topic'], 'warn'), notifier: 'ok', orders_db: 'alert' },
      paths: { 'notifier-db': 'alert' },
      labels: { o1: ['92% busy', 'warn'], topic: ['absorbing the burst', 'warn'], orders_db: ['writes take 900 ms', 'alert'] },
      fill: { topic: 0.35 },
      speed: 2.2,
    },
  },
]

// The chapter names on the progress strip: index 0 is the opening.
export const NAMES = ['Start', 'Learn', 'Design', 'Solve']

// The kind of a part id in the full system, so a tap on any part (3D or 2D) finds its card.
export const kindOf = (id) => (FULL.parts[id] ? FULL.parts[id].kind : null)

// What a tapped part says (the card's title is the part's own name, so two servers can have different titles). `article` is the slug of the matching article; the card shows "Learn it" only when the loaded article list
// has it (the prototype has few articles, and a link to a missing page is worse than none). `ask` is the one question interviewers ask.
export const PART_INFO = {
  laptop: { what: 'Customers placing and checking orders. Every tap is one request.', ask: 'How many orders a second at the dinner peak?', article: null },
  lb: { what: 'Spreads requests over the order servers, and stops sending to one that stops answering.', ask: 'What happens when one order server dies?', article: 'load-balancing' },
  server: { what: 'Runs the order or menu code. It keeps no state of its own, so any copy can answer any request.', ask: 'Where does the order status live?', article: null },
  kafka: { what: 'An ordered log of order changes. It holds each event until the notifier takes it, so a spike waits here instead of failing.', ask: 'Why a topic, not a direct call?', article: null },
  consumer: { what: 'Reads order events and tells the customer, then writes the new status.', ask: 'What if an event is delivered twice?', article: null },
  db: { what: 'The source of truth for every order and its status.', ask: 'What breaks first when traffic triples?', article: null },
  cache: { what: 'Keeps the hot menu reads in memory, so the database is asked far less often.', ask: 'How does the cache learn that a price changed?', article: 'caching' },
}

// The status words a card shows after "Now:" when the step has no label for the part.
export const STATE_WORD = { ok: 'healthy', warn: 'busy', alert: 'failing', dim: 'idle' }

// "Now:" for a part in a step: the step's own label value when it has one ("reads pile up"), else its status word, else nothing. The opening's
// labels are names, not states, so step 0 gets no Now line; a label that is a question is shown as "Interviewers ask" instead.
export const nowOf = (stepIndex, id, steps = STEPS) => {
  const st = steps[stepIndex] && steps[stepIndex].state
  if (!st || stepIndex === 0) return ''
  const label = st.labels && st.labels[id]
  if (label && label[2] && /\?$/.test(label[2])) return ''
  if (label && label[0]) return label[0]
  const tone = st.parts && st.parts[id]
  return (tone && STATE_WORD[tone]) || ''
}

// The question pinned to a part in this step, when the step is the interview one; otherwise the part kind's own question.
export const askOf = (stepIndex, id, steps = STEPS) => {
  const label = steps[stepIndex] && steps[stepIndex].state.labels && steps[stepIndex].state.labels[id]
  if (label && label[2] && /\?$/.test(label[2])) return label[2]
  const info = PART_INFO[kindOf(id)]
  return info ? info.ask : ''
}

// The state with every part that is not of `kind` dimmed: the legend chip's "highlight those parts". Pure, so the story passes the result
// straight to the engine and the 2D drawing alike, and an empty `kind` returns the state unchanged.
export const highlightState = (state, system, kind) => {
  if (!kind) return state
  const parts = {}
  for (const [id, p] of Object.entries(system.parts)) {
    const own = state.parts && state.parts[id]
    parts[id] = p.kind === kind ? (own === 'hidden' ? 'hidden' : own || 'ok') : own === 'hidden' ? 'hidden' : 'dim'
  }
  return { ...state, parts }
}

// The first part id of a kind (legend chips open its card); null when the system has none.
export const firstOfKind = (kind, system = FULL) => Object.keys(system.parts).find((id) => system.parts[id].kind === kind) || null

// The system a story step shows: the step's own.
export const sysOf = (step) => step.system
