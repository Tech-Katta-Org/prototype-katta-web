// The landing's one system and its four steps (FRONTEND.md 3.3): the order system the two problems use. Plain data and pure
// functions, so the 3D scene, the 2D figure, the part cards and the tests all read the same facts.

const P = (kind, x, z, name, extra = {}) => ({ kind, x, z, name, ...extra })

// Positions are in the 3D world's units (one unit is about a part's width). The main line runs left to right, as an order does:
// phones -> load balancer -> order servers -> order_events -> notifier -> orders_db. The menu service stands on a row of its own above the
// order servers with the cache next to it, so the cache and its paths never cross the main line.
export const SYSTEM = Object.freeze({
  parts: {
    phones: P('laptop', -3.6, 0, 'Phones'),
    lb: P('lb', 0.6, 0, 'Load balancer'),
    os0: P('server', 5, -1.4, 'Order server'),
    os1: P('server', 5, 1.4, 'Order server'),
    topic: P('kafka', 10.4, 0, 'order_events', { partitions: 3 }),
    notifier: P('consumer', 15.4, 0, 'Notifier'),
    db: P('db', 20.4, 0, 'orders_db'),
    menu: P('server', 5, -5, 'Menu service'),
    cache: P('cache', 9.4, -5, 'Cache'),
  },
  paths: {
    'phones-lb': ['phones', 'lb'],
    'lb-os0': ['lb', 'os0'],
    'lb-os1': ['lb', 'os1'],
    'os0-topic': ['os0', 'topic'],
    'os1-topic': ['os1', 'topic'],
    'topic-notifier': ['topic', 'notifier'],
    'notifier-db': ['notifier', 'db'],
    // drawn from the menu service so the line runs along its own row and into the load balancer from above, not through the order servers
    'lb-menu': ['menu', 'lb'],
    // reads go straight to the database until the cache arrives, then through it (the direct path is dimmed from then on)
    'menu-db': ['menu', 'db'],
    'menu-cache': ['menu', 'cache'],
    'cache-db': ['cache', 'db'],
  },
})

// The 2D figure draws the same parts with their columns pulled together: the 3D uses perspective to fit a long system on a screen, a flat
// drawing has no such trick, so it is shortened until its names are readable at the width the page gives it.
export const flatten = (system, k) => ({
  parts: Object.fromEntries(Object.entries(system.parts).map(([id, p]) => [id, { ...p, x: p.x * k }])),
  paths: system.paths,
})
export const FLAT_SYSTEM = Object.freeze(flatten(SYSTEM, 0.72))

const NO_CACHE = { cache: 'hidden' }
const CACHE_PATHS_OFF = { 'menu-db': 'dim' }
// every part's name pill in the opening: the first thing a reader sees is what each block is
const NAMES_ONLY = { phones: [''], lb: [''], os0: ['', '', 'Order servers ×2'], topic: [''], notifier: [''], db: [''], menu: [''] }

// Each step is { state, after?, cam }. `state` is what the scene shows as the chapter arrives (while the scroll plays the change);
// `after` is where the chapter ends while its words are read, so a chapter can tell a short story with the scroll (reads pile up,
// then the cache takes them). The shapes are the 3D world's own: parts {id: tone}, paths {id: tone}, labels {id: [value, tone, text]}.
export const STEPS = Object.freeze([
  // 00 the opening: everything calm, the camera far enough to see the whole line; no cache yet
  {
    name: 'Start',
    state: { parts: NO_CACHE, labels: NAMES_ONLY, speed: 0.8 },
    cam: { side: false, t: [8.4, -1.8], cx: 0.65, sy: 0.64, zoom: 1.15, el: 32, az: 30, phone: { az: 68, el: 40, dist: 70, sy: 0.74, phoneSy: 0.74, phoneZoom: 1 } },
  },
  // 01 learn: the menu is read far more than it is written, so reads pile up on the database; then the cache appears and takes them
  {
    name: 'Learn',
    state: {
      parts: { menu: 'warn', db: 'warn', ...NO_CACHE },
      labels: { menu: ['slow to load', 'warn'], db: ['reads pile up', 'warn'], topic: [''], notifier: [''] },
      speed: 1.8,
    },
    after: {
      parts: { menu: 'ok', cache: 'ok', db: 'ok' },
      paths: CACHE_PATHS_OFF,
      labels: { menu: [''], cache: ['takes the load', 'ok'], db: ['reads drop', 'ok'], topic: [''], notifier: [''] },
      speed: 1.2,
    },
    cam: { hold: true, t: [13.2, -2.4], dist: 48, az: 18, el: 28, phoneSy: 0.3, phone: { t: [12, -2.4], dist: 62, az: 40, el: 36, phoneZoom: 1 } },
  },
  // 02 design: an interviewer's questions, each pinned to the part it is about; the camera turns to the topic and the notifier
  {
    name: 'Design',
    state: {
      parts: { os0: 'ok', topic: 'ok', notifier: 'ok', cache: 'ok' },
      paths: CACHE_PATHS_OFF,
      labels: {
        os0: ['', '', 'What if two servers change one order at once?'],
        topic: ['', '', 'Why a topic, not a direct call?'],
        notifier: ['', '', 'What if the notifier is down?'],
      },
      speed: 1.2,
    },
    cam: { hold: true, t: [9.5, -0.5], dist: 30, az: 55, el: 32, phoneSy: 0.3, phone: { t: [10.5, -0.5], dist: 44, az: 62, el: 38, phoneZoom: 1 } },
  },
  // 03 solve: a heavier evening; the servers and the topic strain, then the stress test finds the breaking point: one part goes red
  {
    name: 'Solve',
    state: {
      parts: { os0: 'warn', os1: 'warn', topic: 'warn', notifier: 'warn', db: 'warn', cache: 'ok' },
      paths: CACHE_PATHS_OFF,
      labels: { os0: ['very busy', 'warn'], topic: ['backlog grows', 'warn'], db: ['writes slow down', 'warn'] },
      speed: 2.4,
    },
    after: {
      parts: { os0: 'warn', os1: 'warn', topic: 'warn', notifier: 'warn', db: 'alert', cache: 'ok' },
      paths: CACHE_PATHS_OFF,
      labels: { os0: ['very busy', 'warn'], topic: ['backlog grows', 'warn'], db: ['breaks first', 'alert'] },
      speed: 2.4,
    },
    cam: { hold: true, t: [9, -2], dist: 58, az: 34, el: 52, phoneSy: 0.3, phone: { t: [11, -1.5], dist: 92, az: 66, el: 58, phoneSy: 0.26, phoneZoom: 1 } },
  },
])

export const CHAPTER_NAMES = STEPS.map((s) => s.name)

// The part cards (FRONTEND.md 3.3): what a part does, one question an interviewer asks about it, and the article that teaches it when
// the content has one. `learn` is an article slug; the card links to it only if the shared article list holds it, so no link ever dead-ends.
export const PART_INFO = Object.freeze({
  phones: { name: 'Phones', kind: 'laptop', what: 'Diners and couriers with the app open. Every refresh of an order is one request.', ask: 'How many requests a second at the dinner peak?', learn: null },
  lb: { name: 'Load balancer', kind: 'lb', what: 'Spreads requests over the order servers and stops sending to one that has failed.', ask: 'What happens when one order server dies?', learn: 'load-balancing' },
  os0: { name: 'Order server', kind: 'server', what: 'Takes an order or a status change, saves it and publishes an event, so nothing waits on the notifier.', ask: 'What if two servers change one order at once?', learn: null },
  os1: { name: 'Order server', kind: 'server', what: 'A second copy of the order server: more copies take more requests, and one can fail without stopping orders.', ask: 'How do you add servers without losing an update?', learn: null },
  topic: { name: 'order_events topic', kind: 'kafka', what: 'An ordered log of every change to an order. The notifier reads it at its own pace, so a spike waits here instead of failing.', ask: 'Why a topic, not a direct call?', learn: 'kafka-in-practice' },
  notifier: { name: 'Notifier', kind: 'consumer', what: 'Reads order events, tells the diner’s phone and records the new status in orders_db.', ask: 'What if the notifier is down?', learn: null },
  db: { name: 'orders_db', kind: 'db', what: 'The source of truth for every order and its status.', ask: 'Where does a status write go when the database is slow?', learn: null },
  menu: { name: 'Menu service', kind: 'server', what: 'Serves the menu a diner browses. Reads far outnumber writes, so it is the first thing to cache.', ask: 'How stale may a menu be?', learn: null },
  cache: { name: 'Cache', kind: 'cache', what: 'Keeps recent menu reads in memory, so most reads never reach the database.', ask: 'What happens when the cache is cold?', learn: 'caching' },
})

// The part colours as chips (Learn step): tapping one highlights the parts of that colour, the rest go quiet
export const LEGEND = Object.freeze([
  { kind: 'laptop', name: 'Phones', pastel: 'mist', ids: ['phones'] },
  { kind: 'lb', name: 'Load balancer', pastel: 'lilac', ids: ['lb'] },
  { kind: 'server', name: 'Servers', pastel: 'sky', ids: ['os0', 'os1', 'menu'] },
  { kind: 'kafka', name: 'Topic', pastel: 'lemon', ids: ['topic'] },
  { kind: 'consumer', name: 'Notifier', pastel: 'lime', ids: ['notifier'] },
  { kind: 'cache', name: 'Cache', pastel: 'peach', ids: ['cache'] },
  { kind: 'db', name: 'Database', pastel: 'mint', ids: ['db'] },
])

const STATE_WORD = { ok: 'healthy', warn: 'busy', alert: 'failing', dim: 'quiet' }

/** the state a chapter is showing at this moment: its end once the words are in, its start before; the cards and the 2D figure read it */
export const shownState = (step, late) => (late && step.after ? step.after : step.state)

/**
 * The "Now:" line of a part's card: the label's value when the step pins one ("reads pile up"), else the state in a word, else nothing
 * (the opening only names parts, so it has no Now line). A pinned question is not a state, so it is the "Interviewers ask" line instead.
 */
export const nowOf = (state, id, chapter) => {
  if (chapter === 0) return ''
  const l = state.labels?.[id]
  if (l && l[0]) return l[0]
  const tone = state.parts?.[id]
  return STATE_WORD[tone] || ''
}

/** the question the step pins to a part, else the part's own question: a card always has one */
export const askOf = (state, id) => {
  const l = state.labels?.[id]
  return l && l[2] && /\?$/.test(l[2]) ? l[2] : PART_INFO[id].ask
}

/** the tone class of a part's Now line (ok, warn, alert or none), so the card colours it like the part */
export const toneOf = (state, id) => state.parts?.[id] || ''

/**
 * Mark every part that is not in `ids` as quiet, so a legend chip can spotlight its parts. Returns the state unchanged for no selection,
 * and never touches a hidden part (a chip must not bring the cache back before the story has).
 */
export const spotlight = (state, ids) => {
  if (!ids || !ids.length) return state
  const parts = { ...state.parts }
  for (const id of Object.keys(SYSTEM.parts)) {
    if (parts[id] === 'hidden') continue
    if (!ids.includes(id)) parts[id] = 'dim'
  }
  return { ...state, parts }
}

/** the Learn link of a part: the lesson's address when the article list holds the slug, else null */
export const learnTarget = (info, bySlug, pathOf) => {
  const slug = PART_INFO[info]?.learn
  const hit = slug && bySlug ? bySlug.get(slug) : null
  return hit ? { title: hit.article.title, to: pathOf(hit.article) } : null
}

// The canvas glimpse's own small scene (FRONTEND.md 3.3): the first version of the problem's design, three parts in a row. It is a second,
// separate scene so the glimpse can start when it scrolls into view, whatever the story above is doing.
export const GLIMPSE_SYSTEM = Object.freeze({
  parts: {
    phones: P('laptop', 0, 0, 'Phones'),
    server: P('server', 4.2, 0, 'Order server'),
    db: P('db', 8.4, 0, 'orders_db'),
  },
  paths: { 'phones-server': ['phones', 'server'], 'server-db': ['server', 'db'] },
})
export const GLIMPSE_STATE = Object.freeze({ parts: {}, labels: { phones: [''], server: [''], db: [''] }, speed: 0.9 })
// one fixed shot: the row seen slightly from above, centred, close enough that the pills stay inside the small frame
export const GLIMPSE_CAMERA = Object.freeze({ t: [4.2, 0], dist: 26, az: 38, el: 30, sx: 0.5, sy: 0.55, phoneSy: 0.55 })
