// world-lazy: the 3D engine, loaded when it is wanted and not when the page opens (FRONTEND.md 10: the 3D engine is its own chunk, about
// 160 KB, and the first view stays under 150 KB). Pages never import world.js; they import createLazyWorld from here. It answers at once with an
// object that remembers what the page tells it (system, state, camera, labels) and replays it on the real engine the moment that arrives,
// so a caller does not care whether the engine is there yet. Until then the page shows its poster (an image of the same scene).
//
// 3D is the default (owner, 2026-11-29). The scene stays flat only when view-pref.js's chooseView says so: no WebGL, a lost context, the
// reader's 2D choice, or reduced motion until they ask for 3D. The page is told through onMode so React draws the 2D drawing and the button.
//
// When the engine loads (spec 3.3): after the first scroll (scroll stories), a tap on the scene, or 4 s of idle, never before the first view
// has painted, so a tap on a link in the first moments is answered.
import { chooseView, reducedMotion, setView2d, view2d } from './view-pref.js'

// Earliest moment the engine starts by itself. It was 4 s, and the owner saw the landing "frozen" on its poster for those seconds
// (2026-12-18), so now it is right after the first paint: the load event plus two frames already guarantee the first view is on screen.
export const IDLE_AT = 0
// The longest the start waits for an idle moment after the first paint, so a busy main thread can delay 3D by a beat but never by seconds.
const IDLE_TIMEOUT = 300
// sessionStorage, not localStorage: "Try it in 3D" under reduced motion is a choice for this visit; a later visit asks again.
const PLAY_KEY = 'tk-3d-played'

// The import is made once per visit, so a second scene (the canvas glimpse) reuses the chunk. A failed import is forgotten, so the next
// attempt retries instead of replaying the same network error for ever.
let engine = null
export const loadEngine = () => {
  if (!engine) {
    engine = import('./world.js').catch((err) => {
      engine = null
      throw err
    })
  }
  return engine
}

// Can this browser draw the 3D? It needs WebGL2: three.js r163 and later (this site pins 0.170) no longer runs on WebGL1, so a browser with
// only WebGL1 would fail at the first frame; asking for webgl2 alone sends it to the flat view at once with the right explanation.
// One throw-away canvas, once, and only when 3D is about to start (not on every page load); the
// context is released at once because browsers allow only a handful of live ones.
let probed = null
export const hasWebGL = () => {
  if (probed === null) {
    try {
      const c = document.createElement('canvas')
      const gl = c.getContext('webgl2')
      probed = !!gl
      const lose = gl && gl.getExtension('WEBGL_lose_context')
      if (lose) lose.loseContext()
    } catch {
      probed = false
    }
  }
  return probed
}

const playedThisVisit = () => {
  try {
    return !!window.sessionStorage.getItem(PLAY_KEY)
  } catch {
    return false
  }
}

// Runs `fn` once the page has loaded and painted (two frames after load) and the browser is briefly idle: 3D never competes with the first
// view, and it no longer sits behind a fixed multi-second wait.
const afterFirstView = (fn) => {
  const idle = () => {
    if ('requestIdleCallback' in window) window.requestIdleCallback(fn, { timeout: IDLE_TIMEOUT })
    else setTimeout(fn, 50)
  }
  // two frames: the first rAF runs before the paint, the second after it, so the poster is already on screen when the engine starts
  const painted = () => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(() => requestAnimationFrame(idle)) : idle())
  const go = () => {
    const left = IDLE_AT - performance.now()
    if (left > 0) setTimeout(go, left)
    else painted()
  }
  if (document.readyState === 'complete') go()
  else window.addEventListener('load', go, { once: true })
}

// When the reader last scrolled. One passive listener for the page (added the first time a scene asks), so every scene can ask "is the page still moving?".
// Building a 3D engine is 200 to 700 ms of work on the main thread (a WebGL context, the light probe, every shader); started in the middle of a scroll it is the
// glitch the owner saw just above "What's inside", so a scene that is not needed this instant waits until the scrolling has stopped.
let lastScrollAt = 0
let watching = false
const watchScroll = () => {
  if (watching) return
  watching = true
  window.addEventListener('scroll', () => { lastScrollAt = performance.now() }, { passive: true })
}
export const SCROLL_QUIET = 180
// Calls `fn` once the page has not scrolled for SCROLL_QUIET ms and the browser is idle. Checks again later while the page keeps moving; `isDead` stops the wait.
export const whenScrollQuiet = (fn, isDead = () => false) => {
  watchScroll()
  const check = () => {
    if (isDead()) return
    const wait = SCROLL_QUIET - (performance.now() - lastScrollAt)
    if (wait > 0) setTimeout(check, wait)
    else if ('requestIdleCallback' in window) window.requestIdleCallback(() => (performance.now() - lastScrollAt >= SCROLL_QUIET ? fn() : check()), { timeout: 1500 })
    else setTimeout(fn, 0)
  }
  check()
}

// host: an empty element the world draws in (it owns the canvas and the labels inside it, because a canvas whose context was released cannot
// draw again, so going 2D and back needs a fresh one and React must not own it).
// opts: start 'idle' | 'visible' (a card: when it scrolls into view) | 'scroll' (a scroll story: also on the first scroll) | 'now' (the problem canvas: the reader came to draw, so
//       3D starts as soon as the page has mounted, not after the landing's 4 s wait); arrows puts arrowheads on the paths (the problem canvas);
//       onMode({ status, mode, why }) is called on every change; status is 'poster' | 'loading' | 'on' | 'flat'.
export const createLazyWorld = (host, { start = 'idle', reduced = reducedMotion(), still = false, label = '', arrows = false, maxDpr = Infinity, onMode = () => {} } = {}) => {
  let real = null
  let canvas = null
  let dead = false
  let started = false
  let chose2d = false // a start still waiting (idle time) must not bring 3D back over the reader's choice
  const cleanups = []
  const readyCbs = []
  const frameCbs = new Set() // onFrame subscribers, replayed on the real engine when it arrives
  const kept = { system: null, state: null, camera: null, band: null, top: null, minX: null, mode: null, pick: null, groups: null, selected: null, overlay: null }

  const emit = (status, why = '') => onMode({ status, mode: status === 'flat' ? '2d' : '3d', why })

  // Fresh canvas and label layer each time 3D starts (see the comment on host).
  const mountCanvas = () => {
    host.replaceChildren()
    canvas = document.createElement('canvas')
    const overlay = document.createElement('div')
    overlay.className = 'overlay'
    overlay.setAttribute('aria-hidden', 'true')
    host.append(canvas, overlay)
    return overlay
  }

  const toFlat = (why, remember) => {
    if (remember) setView2d(true)
    if (canvas) canvas.removeEventListener('webglcontextlost', onLost)
    if (real) {
      try {
        real.destroy()
      } catch {
        /* already gone */
      }
      real = null
    }
    host.replaceChildren()
    canvas = null
    started = false
    chose2d = true
    emit('flat', why)
  }
  // The browser took the graphics context (a phone short of memory): show the flat view for this visit only, without saving a choice
  // the reader never made.
  function onLost(e) {
    if (e.preventDefault) e.preventDefault()
    if (real) toFlat('context-lost', false)
  }

  // Starts the engine: checks WebGL, loads the chunk, builds the world and replays what the page said; any failure becomes the flat view.
  const run = async () => {
    if (started || dead) return
    started = true
    chose2d = false
    emit('loading')
    try {
      if (!hasWebGL()) {
        started = false
        chose2d = true
        emit('flat', 'no-webgl')
        return
      }
      const m = await loadEngine()
      // the reader pressed 2D while the engine was still arriving: the choice stands, and nothing is mounted
      if (dead || chose2d) return
      const overlay = mountCanvas()
      real = m.createWorld(canvas, overlay, { reduced, still, label, arrows, maxDpr }) || null
      if (!real) {
        started = false
        chose2d = true
        emit('flat', 'no-webgl')
        return
      }
    } catch {
      started = false
      chose2d = true
      emit('flat', 'load-failed')
      return
    }
    canvas.addEventListener('webglcontextlost', onLost)
    // What the page said so far, in the order it matters; the camera is set where it was so there is no flight from the default.
    if (kept.system) real.setSystem(kept.system.a, kept.system.o)
    if (kept.groups) real.setGroups(kept.groups.a)
    if (kept.selected) real.setSelected(kept.selected.a)
    if (kept.state) real.setState(kept.state.a, kept.state.o)
    if (kept.overlay) real.setOverlay(kept.overlay.a)
    if (kept.band !== null) real.setLabelBand(kept.band)
    if (kept.top !== null) real.setLabelTop(kept.top)
    if (kept.minX !== null) real.setLabelMinX(kept.minX)
    if (kept.mode !== null) real.setLabelMode(kept.mode)
    if (kept.pick) real.onPick(kept.pick)
    if (kept.camera) real.setCamera(kept.camera.a, { ...(kept.camera.o || {}), instant: true })
    for (const cb of frameCbs) real.onFrame(cb)
    emit('on')
    readyCbs.splice(0).forEach((f) => f(real))
  }
  const autoRun = () => {
    if (!chose2d) run()
  }

  // "Try it in 3D": the reader asks, so it is remembered for this visit (reduced motion) and the stored 2D choice is cleared.
  const to3d = () => {
    setView2d(false)
    try {
      window.sessionStorage.setItem(PLAY_KEY, '1')
    } catch {
      /* storage blocked: it holds for this page only */
    }
    started = false
    run()
  }

  // Decide the first view, then arrange when 3D starts.
  const first = chooseView({ prefers2d: view2d(), reduced, played3d: playedThisVisit() })
  if (first.mode === '2d') {
    chose2d = true
    emit('flat', first.why)
  } else {
    emit('poster')
    if (start === 'now') autoRun()
    else if (start === 'visible') {
      if (typeof IntersectionObserver === 'undefined') afterFirstView(autoRun)
      else {
        // A card is built before it is seen, one and a half screens ahead and in a pause of the scroll, so the engine's start never lands on the frames the
        // reader is looking at. If they scroll faster than that, the flat drawing under the canvas is what they see until the pause (see Glimpse).
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            io.disconnect()
            afterFirstView(() => whenScrollQuiet(autoRun, () => dead))
          }
        }, { rootMargin: `${Math.round((window.innerHeight || 800) * 1.5)}px 0px` })
        io.observe(host)
        cleanups.push(() => io.disconnect())
      }
    } else {
      afterFirstView(autoRun)
      if (start === 'scroll') {
        // the story is driven by the scroll, so the first real scroll needs 3D now, not at IDLE_AT
        const onScroll = () => {
          if (window.scrollY > 40) {
            window.removeEventListener('scroll', onScroll)
            autoRun()
          }
        }
        window.addEventListener('scroll', onScroll, { passive: true })
        cleanups.push(() => window.removeEventListener('scroll', onScroll))
      }
      // a press on the picture asks for 3D at once
      const press = () => autoRun()
      host.addEventListener('pointerdown', press, { once: true })
      cleanups.push(() => host.removeEventListener('pointerdown', press))
    }
  }

  // What the page tells us is kept and, when the engine is there, forwarded.
  const keep = (k, method) => (a, o) => {
    kept[k] = { a, o }
    if (real) real[method](a, o)
  }
  // The camera that frames the kept parts, used before the engine exists so a story can place its first shot without it.
  const frame = (pad = 1) => {
    if (real) return real.frame(pad)
    const ps = Object.values((kept.system && kept.system.a && kept.system.a.parts) || {})
    if (!ps.length) return { t: [0, 0], dist: 30 }
    let x0 = Infinity
    let x1 = -Infinity
    let z0 = Infinity
    let z1 = -Infinity
    for (const p of ps) {
      x0 = Math.min(x0, p.x)
      x1 = Math.max(x1, p.x)
      z0 = Math.min(z0, p.z)
      z1 = Math.max(z1, p.z)
    }
    return { t: [(x0 + x1) / 2, (z0 + z1) / 2], dist: (Math.max(x1 - x0, z1 - z0, 4) * 2.2 + 12) * pad }
  }
  const setter = (k, method) => (v) => {
    kept[k] = v
    if (real) real[method](v)
  }

  return {
    get ready() { return !!real },
    play: run,
    to2d: () => toFlat('view-2d', true),
    to3d,
    onReady: (fn) => (real ? fn(real) : readyCbs.push(fn)),
    setSystem: keep('system', 'setSystem'),
    setState: keep('state', 'setState'),
    // the problem canvas's additions: group boxes and the selection (world.js)
    setGroups: keep('groups', 'setGroups'),
    setSelected: keep('selected', 'setSelected'),
    // temporary arrows that are not part of the design (a Wiring Error's missing arrow), replayed like the rest once the engine arrives
    setOverlay: keep('overlay', 'setOverlay'),
    setCamera: keep('camera', 'setCamera'),
    frame,
    setLabelBand: setter('band', 'setLabelBand'),
    setLabelTop: setter('top', 'setLabelTop'),
    setLabelMinX: setter('minX', 'setLabelMinX'),
    setLabelMode: setter('mode', 'setLabelMode'),
    // Per-frame callback on the engine's own loop (see world.js); returns the unsubscribe. Subscribed before the engine arrives, it starts when it does.
    onFrame: (cb) => {
      frameCbs.add(cb)
      const off = real ? real.onFrame(cb) : null
      return () => {
        frameCbs.delete(cb)
        if (off) off()
      }
    },
    onPick: (cb) => {
      kept.pick = cb
      if (real) real.onPick(cb)
    },
    pickAt: (...a) => (real ? real.pickAt(...a) : null),
    groundAt: (...a) => (real ? real.groundAt(...a) : null),
    getCamera: () => (real ? real.getCamera() : { ...((kept.camera && kept.camera.a) || {}), t: [...(((kept.camera && kept.camera.a) || {}).t || [0, 0])] }),
    screenOf: (id) => (real ? real.screenOf(id) : null),
    boundsOf: (id, out) => (real ? real.boundsOf(id, out) : false),
    viewStamp: () => (real ? real.viewStamp() : 0),
    destroy: () => {
      dead = true
      cleanups.forEach((f) => f())
      if (canvas) canvas.removeEventListener('webglcontextlost', onLost)
      if (real) {
        try {
          real.destroy()
        } catch {
          /* already gone */
        }
        real = null
      }
      host.replaceChildren()
    },
  }
}
