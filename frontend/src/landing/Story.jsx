// Story: the landing's pinned, scroll-driven 3D story over one system (FRONTEND.md 3.3). The 3D engine, the posters and the 2D drawing come from
// ../world; the maths is in story.js and the data in system.js. The scroll position is the only thing that moves the camera (no timers). Per frame the
// engine is driven imperatively (a React render per scroll frame would be far too slow); React state changes only when the step or the card changes.
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from '../router.js'
import { withBase } from '../paths.js'
import { useContent } from '../content.jsx'
import { useTheme } from '../shell/useTheme.js'
import { Figure2D } from '../world/Figure2D.jsx'
import { ViewSwitch } from '../world/ViewSwitch.jsx'
import { useLazyWorld } from '../world/useLazyWorld.js'
import { reducedMotion } from '../world/view-pref.js'
import { LEGEND, pastelOf } from '../world/palette.js'
import { CAM_RATE, SCROLL_RATE, STATE_RATE, camsFor, clamp, damp, ease, lerpCam, onChange, progressOf, revealFor, stepAt, unionOf } from './story.js'
import { NAMES, STEPS, highlightState } from './system.js'
import { PartCard } from './PartCard.jsx'
import { TapRing } from './TapRing.jsx'

const LAST = STEPS.length - 1

// The poster: the scene as an image in the page's theme and the screen's size, shown from the first paint (it is the biggest thing the first view
// paints) until the live 3D takes over. Made by dev/make-posters.mjs.
const Poster = ({ theme }) => {
  const src = (size) => withBase(`/posters/landing-${theme}-${size}.webp`)
  return (
    <picture className="poster-pic">
      <source media="(max-width: 760px)" srcSet={src('phone')} />
      <img className="poster" src={src('wide')} width="1280" height="720" alt="" aria-hidden="true" fetchpriority="high" decoding="async" />
    </picture>
  )
}

// A coloured dot beside a part's name in the words, the same colour as its 3D model and its label (FRONTEND.md 3.9).
const Dot = ({ kind }) => <i className="pdot" style={{ '--c': `var(--${pastelOf(kind)})` }} aria-hidden="true" />

export const Story = () => {
  const rootRef = useRef(null)
  const stageRef = useRef(null)
  const hostRef = useRef(null)
  const stepRefs = useRef([])
  const updateRef = useRef(null)
  const { theme } = useTheme()
  const { articles } = useContent()
  const { world, view } = useLazyWorld(hostRef, {
    start: 'scroll',
    // why: 1.5, not the device's 2 or 3: the full-screen canvas with antialiasing is the costliest thing on the page, and the step from 1.5 to 2 is hard to see on a scene of soft shapes
    maxDpr: 1.5,
    label: 'A system in 3D: phones, a load balancer, order servers, a topic, a notifier, a cache and the orders database. Tap a part to learn what it does.',
  })
  const [i, setI] = useState(0) // the step the progress strip shows
  const [cur, setCur] = useState(0) // the step the scene shows (changes when a step's change has played)
  const [open, setOpen] = useState(null) // { id, anchor }
  const [kind, setKind] = useState('') // the legend chip that is on
  const [hint, setHint] = useState(true) // the "tap a part" ring, until a tap or a scroll
  const flatRef = useRef(false)
  const kindRef = useRef('')
  flatRef.current = view.mode === '2d'
  kindRef.current = kind

  // A tap on a part (3D pick, or a 2D button): open its card beside it (a sheet on phones) and drop the hint.
  const openPart = useCallback((id, rect) => {
    if (!id) return
    setHint(false)
    let anchor = null
    if (rect) anchor = { x: rect.right, y: rect.top }
    else if (world && hostRef.current) {
      const xy = world.screenOf(id)
      const r = hostRef.current.getBoundingClientRect()
      if (xy) anchor = { x: r.left + xy[0], y: r.top + xy[1] }
    }
    setOpen({ id, anchor })
  }, [world])
  const closeCard = useCallback(() => setOpen(null), [])
  const dropHint = useCallback(() => setHint(false), [])

  useEffect(() => {
    if (world) world.onPick((id) => id && openPart(id))
  }, [world, openPart])

  // The scroll drives everything: which step shows, the words' fade, and (in 3D) the camera, the state blend and the reveal of new parts.
  useEffect(() => {
    if (!world) return undefined
    const els = stepRefs.current
    const stage = stageRef.current
    const root = rootRef.current
    const host = hostRef.current
    const reduced = reducedMotion()
    let cams = camsFor(STEPS, window.innerWidth)
    let tops = null
    let storyEnd = Infinity
    let raf = 0
    let introRaf = 0
    let lastStep = -1
    let sysKey = ''
    // why: React is told only when the step or the card changes, never per scroll frame (a render per frame would cost more than the scene itself)
    const pushStep = onChange(-1, setI)
    const pushCur = onChange(-1, setCur)
    // style writes only when the value changed: an unchanged custom property still makes the browser check what it affects
    const setVar = (el, name, v) => {
      const key = `__${name}`
      if (el[key] !== v) {
        el[key] = v
        el.style.setProperty(name, v)
      }
    }
    const system = (key, sys) => {
      if (key !== sysKey) {
        sysKey = key
        world.setSystem(sys)
      }
    }
    // the legend chip's highlight is applied to whichever state is about to be shown
    const stateOf = (step) => highlightState(step.state, step.system, kindRef.current)
    // where each section is comes from a cache measured on load and resize, never per frame (see story.js stepAt)
    const measure = () => {
      tops = els.map((el) => el.getBoundingClientRect().top + window.scrollY)
      storyEnd = root.getBoundingClientRect().bottom + window.scrollY
    }
    // `y` is the eased scroll position (see frame below), not window.scrollY: everything the reader sees follows it
    const update = (y) => {
      if (!tops) measure()
      const { i: n, a, t } = stepAt(tops, y, window.innerHeight)
      root.classList.toggle('at-hero', n === 0)
      // below the story the 2D / 3D button has nothing to switch, so it steps aside once the story's end is above the middle of the screen
      root.classList.toggle('past', y + window.innerHeight * 0.5 > storyEnd)
      // the words: the incoming ones rise as you scroll (--t), the outgoing ones lift away and fade (--o); both follow the scroll, both ways
      els.forEach((el, k) => {
        if (k === 0) return
        const tin = k === n ? ease(t) : k < n ? 1 : 0
        const out = k === n - 1 ? clamp((a - 0.35) * 2.4) : k < n - 1 ? 1 : 0
        setVar(el, '--t', tin.toFixed(3))
        setVar(el, '--o', out.toFixed(3))
        const live = k === n && t > 0.5
        if (el.__live !== live) {
          el.__live = live
          el.classList.toggle('live', live)
        }
      })
      if (!flatRef.current) {
        world.setLabelBand(0.94) // labels fade out with --read once the words come in
        const step = STEPS[n]
        const prev = STEPS[Math.max(0, n - 1)]
        if (n === 0) {
          system('s0', step.system)
          world.setState(stateOf(step), { rate: STATE_RATE })
          if (!introRaf) world.setCamera(cams[0].centre, { rate: CAM_RATE })
          setVar(host, '--side', '0')
          setVar(stage, '--read', '0')
        } else if (a < 1) {
          // phase 1: from the previous step to this one, driven by the scroll
          const m = ease(a)
          system(`u${n}`, unionOf(prev.system, step.system))
          world.setState({ ...stateOf(step), avoid: 0 }, { from: stateOf(prev), mix: m, reveal: revealFor(prev.system.parts, step.system.parts, a), rate: STATE_RATE })
          world.setCamera(lerpCam(cams[n - 1].side ? cams[n - 1].aside : cams[n - 1].centre, cams[n].centre, m), { rate: CAM_RATE })
          setVar(host, '--side', ((1 - m) * (cams[n - 1].side && n - 1 > 0 ? 1 : 0)).toFixed(3))
          setVar(stage, '--read', (n - 1 > 0 ? 1 - clamp(a / 0.25) : 0).toFixed(3))
        } else {
          // phase 2: this step, while its words come in; the scene slides aside
          system(`s${n}`, step.system)
          const k = ease(t)
          const side = cams[n].side
          world.setState({ ...stateOf(step), avoid: side && k > 0.5 ? 0.47 : 0 }, { rate: STATE_RATE })
          world.setCamera(lerpCam(cams[n].centre, cams[n].aside, k), { rate: CAM_RATE })
          setVar(host, '--side', (side ? k : 0).toFixed(3))
          setVar(stage, '--read', k.toFixed(3))
        }
      } else {
        setVar(stage, '--read', '0')
      }
      const frac = progressOf(n, a, t)
      lastStep = n
      pushStep(n)
      pushCur(Math.max(0, Math.min(LAST, Math.round(frac))))
    }
    // why: the one loop of the story. It chases the real scroll position with an ease, redraws, and stops itself once it has arrived, so a page at rest costs
    // nothing. Reduced motion lands on the position at once (no easing, as for the 3D). Passive scroll listener, one read of scrollY per frame, no layout reads.
    let eased = window.scrollY
    let lastT = 0
    const frame = (now) => {
      raf = 0
      const target = window.scrollY
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60
      lastT = now
      eased = reduced ? target : Math.abs(target - eased) < 0.4 ? target : damp(eased, target, dt, SCROLL_RATE)
      update(eased)
      if (eased !== target) raf = requestAnimationFrame(frame)
      else lastT = 0
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    updateRef.current = onScroll
    const onResize = () => {
      tops = null
      cams = camsFor(STEPS, window.innerWidth)
      onScroll()
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    if (ro) {
      ro.observe(root)
      ro.observe(document.documentElement)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onResize)
    window.addEventListener('load', onResize, { once: true })
    // the opening builds itself: parts rise out of the floor one by one, from the phones to the database (once the engine has arrived; until then
    // the page shows its poster). Skipped for reduced motion, and abandoned the moment the reader scrolls on.
    world.setSystem(STEPS[0].system)
    sysKey = 's0'
    world.setState(STEPS[0].state)
    world.setCamera(cams[0].centre, { instant: true })
    const intro = () => {
      if (reduced || lastStep > 0) return
      const order = Object.entries(STEPS[0].system.parts).sort((p, q) => p[1].x - q[1].x || p[1].z - q[1].z).map(([id]) => id)
      const t0 = performance.now()
      const tick = (now) => {
        if (lastStep > 0) {
          introRaf = 0
          return
        }
        const t = (now - t0) / 1000
        const reveal = {}
        order.forEach((id, k) => {
          reveal[id] = clamp((t - 0.15 - k * 0.13) / 0.45)
        })
        world.setState(STEPS[0].state, { reveal, rate: 12 })
        if (t < 0.6 + order.length * 0.13) introRaf = requestAnimationFrame(tick)
        else {
          introRaf = 0
          world.setState(STEPS[0].state)
        }
      }
      tick(t0)
    }
    world.onReady(intro)
    update(eased)
    return () => {
      cancelAnimationFrame(raf)
      cancelAnimationFrame(introRaf)
      updateRef.current = null
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('load', onResize)
      if (ro) ro.disconnect()
    }
  }, [world])

  // when the view changes (3D arrives, or the reader switches), or a legend chip is toggled, drive the scene again from the current scroll
  useEffect(() => {
    if (updateRef.current) updateRef.current()
  }, [view.status, view.mode, kind])

  // the opening is also where the page can be left at the top: a card about a part of another step would be stale, so it closes when the step changes
  useEffect(() => {
    setOpen(null)
  }, [i])

  const scrollNext = () => {
    const el = stepRefs.current[1]
    if (el) window.scrollTo({ top: el.offsetTop + window.innerHeight * 0.28, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }
  const setStep = (k) => (el) => {
    stepRefs.current[k] = el
  }
  // the 2D drawing shows the step's system and state (with the legend highlight), changing as the story's steps change
  const flatStep = STEPS[cur]
  const flatState = highlightState(flatStep.state, flatStep.system, kind)
  const chip = (k) => () => setKind((v) => (v === k ? '' : k))

  return (
    <section ref={rootRef} className={`story landing-story${view.mode === '2d' ? ' flat-view' : ''}`}>
      <div className="stage-wrap">
        <div ref={stageRef} className="stage" data-three={view.status}>
          {view.mode === '3d' && <Poster theme={theme} />}
          <div ref={hostRef} className="world-host" />
          {view.mode === '2d' && (
            <div className="fig-stage">
              <Figure2D system={flatStep.system} state={flatState} onPick={(id, rect) => openPart(id, rect)} pulseId={hint ? 'topic' : null} />
            </div>
          )}
          <div className="progress" aria-hidden="true">
            <span className="mono n">0{i} / 0{LAST}</span>
            <span className="segs">{STEPS.slice(1).map((s, k) => <i key={NAMES[k + 1]} className={k < i ? 'on' : ''} />)}</span>
            <span className="mono name">{NAMES[i]}</span>
          </div>
        </div>
      </div>
      <ViewSwitch world={world} view={view} className="pin" />
      {world && view.status === 'on' && hint && <TapRing world={world} hostRef={hostRef} onGone={dropHint} />}

      <div ref={setStep(0)} className="step hero" data-step="0">
        <h1 className="headline"><span className="thin">System design, practised like LeetCode</span><span className="heavy accent">Draw it, code each part, run the tests</span></h1>
        <p className="lead">Draw a design, write each part's logic in Python, and see which tests it passes. Free while we are in beta.</p>
        <div className="actions">
          <Link className="btn primary lg" to="/home">Start preparing →</Link>
          <button type="button" className="btn lg" onClick={scrollNext}>See how it works ↓</button>
        </div>
        <p className="explore-hint"><span className="eh-tap"><i className="eh-dot" aria-hidden="true" />Tap any part to see what it does</span></p>
      </div>

      <Step setRef={setStep(1)} n={1} data-step="1" kicker="Learn" thin="Reads pile up on the database" heavy="A cache takes the load">
        <p className="lead">Every concept is a short story on one system. Here the {<Dot kind="db" />}orders database fills with reads until a {<Dot kind="cache" />}cache rises to take them.</p>
        <ul className="legend">
          {LEGEND.map(([k, name]) => (
            <li key={k}>
              <button type="button" aria-pressed={kind === k} onClick={chip(k)}>
                <i style={{ background: `var(--${pastelOf(k)})`, borderColor: `var(--${pastelOf(k)}-edge)` }} />{name}
              </button>
            </li>
          ))}
        </ul>
        <div className="actions"><Link className="btn" to="/learn/concepts">Read the concepts →</Link></div>
      </Step>

      <Step setRef={setStep(2)} n={2} data-step="2" kicker="Design" thin="Questions interviewers ask" heavy="Pinned to the part they are about">
        <p className="lead">Each question sits on the part it is about, so you practise saying where the trade-off is.</p>
        <ul className="qs">
          <li><Dot kind="server" />What if an order is sent twice?</li>
          <li><Dot kind="kafka" />Why a topic, not a direct call?</li>
          <li><Dot kind="consumer" />What if the notifier is down?</li>
        </ul>
        <div className="actions"><Link className="btn" to="/learn/interview-questions">Interview guides →</Link></div>
      </Step>

      <Step setRef={setStep(3)} n={3} data-step="3" kicker="Solve" thin="A heavier evening" heavy="Find where it breaks">
        <p className="lead">The stress test sends more orders until one part gives way, and names it.</p>
        <p><span className="verdict-chip">Doesn't Scale · orders_db</span></p>
        <div className="actions">
          <Link className="btn primary" to="/problems/order-status-updates">Solve Order status updates →</Link>
          <Link className="btn" to="/problems">All problems</Link>
        </div>
      </Step>
      {open && <PartCard id={open.id} step={cur} anchor={open.anchor} articles={articles.data} onClose={closeCard} />}
    </section>
  )
}

// One pinned step: its words wait inside a sticky panel while the scene plays the change (the .scrub / .pin / .card structure story.css lays out).
// `data-step` is passed through so tests and the page can find a step by number.
const Step = ({ setRef, n, kicker, thin, heavy, children, ...rest }) => (
  <div ref={setRef} className="step scrub" {...rest}>
    <div className="pin">
      <div className="card">
        <p className="kicker"><span>0{n}</span><i />{kicker}</p>
        <h2 className="headline"><span className="thin">{thin}</span><span className="heavy accent">{heavy}</span></h2>
        {children}
      </div>
    </div>
  </div>
)
