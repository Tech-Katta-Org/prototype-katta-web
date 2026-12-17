// Story: the landing's pinned, scroll-driven 3D story (FRONTEND.md 3.3): a hero and three chapters over one system. Where the page is
// scrolled to decides what the scene shows (src/three/scroll.js); nothing runs on a timer. The scene is drawn by the lazily loaded engine,
// or, where 3D is off, by the 2D figure; the words and the part cards are the same either way.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from '../router.js'
import { useContent } from '../content.jsx'
import { useTheme } from '../shell/useTheme.js'
import { CAM_RATE, STATE_RATE, camsFor, chapterOf, fracOf, frameOf, sceneAt, stepAt, wordsAt } from '../three/scroll.js'
import { reducedMotion } from '../three/world-lazy.js'
import { Stage } from './Stage.jsx'
import { PartCard } from './PartCard.jsx'
import { CHAPTER_NAMES, LEGEND, PART_INFO, STEPS, SYSTEM, shownState, spotlight } from './system.js'

// the story's camera frames the whole system once; each step's shot is derived from it
const FRAMED = frameOf(SYSTEM)
const PHONE = 760

// a part's dot in the colour of its kind, the same as its 3D label (the signature of the site: a named part wears its colour)
const Dot = ({ kind }) => <i className="pdot" style={{ '--c': `var(--k-${kind})` }} aria-hidden="true" />

// Style writes only when the value changed: an unchanged custom property still makes the browser check what it affects.
const setVar = (el, name, v) => {
  const key = `__${name}`
  if (el[key] !== v) {
    el[key] = v
    el.style.setProperty(name, v)
  }
}

export const Story = () => {
  const { learn } = useContent()
  const { theme } = useTheme()
  const rootRef = useRef(null)
  const stepRefs = useRef([])
  const worldRef = useRef(null)
  const ringRef = useRef(null)
  const [flat, setFlat] = useState(false)
  const [view, setView] = useState({ i: 0, late: false })
  // the strip names the chapter the reader is mostly in (nearest whole step), which is not the step that has just started to arrive
  const [chapter, setChapter] = useState(0)
  const [spot, setSpot] = useState(null)
  const [card, setCard] = useState(null) // { id, anchor, y }: the open part card and where the page was when it opened
  const [ring, setRing] = useState(true)
  // The scroll handler runs outside React and must see the latest choices without being re-created on every change.
  const live = useRef({})
  live.current = { spot, flat }
  const updateRef = useRef(() => {})

  // ---- where a part is on the screen, for the card and the pulsing ring ----
  // 3D: the engine projects the part; 2D: the part's box in the figure. Both are viewport coordinates (the stage fills the viewport, so
  // no layout read is needed per frame). null while the poster shows: nothing to point at yet.
  const anchorOf = useCallback((id) => {
    const w = worldRef.current
    const xy = w && !live.current.flat ? w.screenOf(id) : null
    if (xy) return xy
    const g = rootRef.current && rootRef.current.querySelector(`.figure2d [data-part="${id}"]`)
    if (!g) return null
    const r = g.getBoundingClientRect()
    return [r.left + r.width / 2, r.top]
  }, [])

  // a tap on a part (in 3D or in the 2D figure) or on its legend chip: the same card either way, so no reader needs 3D to learn what a part does
  const openPart = useCallback((id) => {
    setRing(false)
    setCard({ id, anchor: anchorOf(id), y: window.scrollY })
  }, [anchorOf])
  // one close path for the button, Escape and a scroll
  const closeCard = useCallback(() => setCard(null), [])

  // ---- the scroll story ----
  useEffect(() => {
    const root = rootRef.current
    const els = stepRefs.current
    const stage = root.querySelector('.stage')
    const reduced = reducedMotion()
    let tops = null
    let end = Infinity
    let cams = camsFor(STEPS, FRAMED, { phone: window.innerWidth <= PHONE })
    let raf = 0
    let lastI = -1
    let lastLate = false
    let lastChapter = 0
    let first = true

    // Section positions come from a cache measured when the page's size changes, never from a layout read per frame: asking for a box right
    // after the style writes of the last frame made the browser lay the page out again on every scroll frame.
    const measure = () => {
      const y = window.scrollY
      tops = els.map((el) => el.getBoundingClientRect().top + y)
      end = root.getBoundingClientRect().bottom + y
      cams = camsFor(STEPS, FRAMED, { phone: window.innerWidth <= PHONE })
    }

    // everything the scroll decides, in one pass: the words, the stage's custom properties, the progress strip and the scene
    const update = () => {
      raf = 0
      if (!tops) measure()
      const vh = window.innerHeight
      const pos = stepAt(tops, window.scrollY, vh)
      const { i, a, t } = pos
      const scene = sceneAt(STEPS, cams, pos)

      // the words: the incoming ones rise as you scroll, the outgoing ones lift away; both follow the scroll, both ways
      root.classList.toggle('at-hero', i === 0)
      els.forEach((el, k) => {
        if (k === 0) return
        const { tin, out } = wordsAt(k, i, a, t)
        setVar(el, '--t', tin.toFixed(3))
        setVar(el, '--o', out.toFixed(3))
        const on = k === i && t > 0.5
        if (el.__live !== on) {
          el.__live = on
          el.classList.toggle('live', on)
        }
      })
      setVar(stage, '--side', scene.side.toFixed(3))
      setVar(stage, '--read', scene.read.toFixed(3))
      // the "Try it in 2D" button belongs to the story, so it steps aside once the last chapter has gone by
      const past = window.scrollY + vh * 0.5 > end
      if (document.body.classList.contains('past-story') !== past) document.body.classList.toggle('past-story', past)

      // a legend chip's highlight belongs to the step it was tapped in
      const sp = i === lastI ? live.current.spot : null
      // React state only changes when the step or its half changes: a handful of times per visit, not per frame
      const late = i > 0 && (STEPS[i].after ? scene.mix > 0.5 && scene.phase === 2 : t > 0.5)
      if (i !== lastI || late !== lastLate) {
        lastI = i
        lastLate = late
        setView({ i, late })
        if (sp !== live.current.spot) setSpot(null)
      }

      const ch = chapterOf(fracOf(i, a, t), STEPS.length)
      if (ch !== lastChapter) {
        lastChapter = ch
        setChapter(ch)
      }

      const w = worldRef.current
      if (w) {
        const to = spotlight(scene.to, sp)
        const from = scene.from ? spotlight(scene.from, sp) : null
        w.setState({ ...to, avoid: scene.avoid || 0 }, from ? { from, mix: scene.mix, rate: STATE_RATE } : { rate: STATE_RATE })
        w.setCamera(scene.camera, first ? { instant: true } : { rate: CAM_RATE })
        first = false
      }
    }
    // many scroll events can arrive per frame; one animation frame does the work for all of them
    const request = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    updateRef.current = update
    // a resize changes every section's position and which camera shots apply (a phone turned), so both are measured again
    const onResize = () => {
      tops = null
      request()
    }
    window.addEventListener('scroll', request, { passive: true })
    window.addEventListener('resize', onResize)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null
    ro?.observe(root)
    ro?.observe(document.documentElement)
    // the web fonts change the words' height, which moves every section below them
    document.fonts?.ready.then(onResize)
    update()
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', request)
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
      document.body.classList.remove('past-story')
    }
  }, [])

  // a legend chip or a flat/3D switch changes what the scene shows without any scroll: draw it now
  useEffect(() => { updateRef.current() }, [spot, flat])

  // the engine arrives later than the page: it gets the current step the moment it exists
  // A tap on a 3D part opens its card; a tap on the floor does nothing (the engine reports null and the card, if open, closes on scroll or Escape).
  const onWorld = useCallback((w) => {
    worldRef.current = w
    if (w) {
      w.onPick((id) => id && openPart(id))
      updateRef.current()
    }
  }, [openPart])

  // scrolling moves the story on, so a card left open closes (and the pulsing ring has done its job)
  useEffect(() => {
    if (!card) return undefined
    const onScroll = () => Math.abs(window.scrollY - card.y) > 80 && setCard(null)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [card])

  // The first hint, in the scene itself: a ring pulsing on the topic until a part is tapped or the page scrolls.
  useEffect(() => {
    if (!ring) return undefined
    let raf = 0
    const tick = () => {
      if (window.scrollY > window.innerHeight * 0.25) {
        setRing(false)
        return
      }
      const el = ringRef.current
      const xy = el && anchorOf('topic')
      if (el) {
        if (xy) {
          el.style.left = `${xy[0]}px`
          el.style.top = `${xy[1] + 10}px`
          el.style.opacity = ''
        } else el.style.opacity = '0'
      }
      raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [ring, anchorOf])

  const bySlug = learn.bySlug
  // what the step is showing right now (its start, or its end once the words are in), with any legend spotlight: the card and the 2D figure read it
  const state = useMemo(() => spotlight(shownState(STEPS[view.i], view.late), spot), [view, spot])
  // the 2D figure follows the step directly (no camera): the same state the 3D would settle on
  const figureState = state

  // a legend chip spotlights its parts (a second tap on the same chip clears it) and opens the card of the first, so it is also the keyboard's way to a card
  const onSpot = (chip) => {
    const same = spot && spot.join() === chip.ids.join()
    setSpot(same ? null : chip.ids)
    if (!same) openPart(chip.ids[0])
  }
  // "See how it works": scroll to the first chapter's words (smoothly, unless the reader asked for less motion)
  const goFirstChapter = () => {
    const el = stepRefs.current[1]
    const top = el.getBoundingClientRect().top + window.scrollY + window.innerHeight * 0.1
    window.scrollTo({ top, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }


  return (
    <section className="story landing-story" ref={rootRef} aria-label="How Tech Katta works, one system over four steps">
      <Stage theme={theme} flat={flat} figureState={figureState} onFlat={setFlat} onWorld={onWorld} onPart={openPart} onPartKey={openPart}>
        <div className="progress" aria-hidden="true">
          <span className="mono n">{`0${chapter} / 0${STEPS.length - 1}`}</span>
          <span className="segs">{STEPS.map((s, k) => <i key={s.name} className={k <= chapter ? 'on' : ''} />)}</span>
          <span className="mono name">{CHAPTER_NAMES[chapter]}</span>
        </div>
      </Stage>

      <div className="step hero" data-step="0" ref={(el) => { stepRefs.current[0] = el }}>
        <h1 className="headline">
          <span className="thin">System design, practised like LeetCode</span>
          <span className="heavy accent">Draw it, code each part, run the tests</span>
        </h1>
        <p className="lead">Pick a real problem, draw the system on a canvas, write what each part does and let the tests tell you whether it holds.</p>
        <div className="actions">
          <Link className="btn primary lg" to="/home">Start preparing<span aria-hidden="true"> →</span></Link>
          <button className="btn lg" type="button" onClick={goFirstChapter}>See how it works<span aria-hidden="true"> ↓</span></button>
        </div>
        <p className="explore-hint"><i className="eh-dot" aria-hidden="true" />Tap any part to see what it does</p>
      </div>

      <div className="step scrub" data-step="1" ref={(el) => { stepRefs.current[1] = el }}>
        <div className="pin"><div className="words">
          <p className="kicker"><span>01</span>Learn</p>
          <h2 className="headline"><span className="thin">Learn the idea in one picture</span><span className="heavy accent">Reads pile up, a cache takes them</span></h2>
          <p className="lead">Each concept is a short story over a real system. Here the menu is read far more than it is written, so <Dot kind="db" />orders_db slows down until a <Dot kind="cache" />cache stands in front of it.</p>
          <ul className="legend" aria-label="The parts, by colour">
            {LEGEND.map((chip) => (
              <li key={chip.name}>
                <button type="button" aria-pressed={!!spot && spot.join() === chip.ids.join()} onClick={() => onSpot(chip)}>
                  <i style={{ background: `var(--${chip.pastel})`, borderColor: `var(--${chip.pastel}-edge)` }} />{chip.name}
                </button>
              </li>
            ))}
          </ul>
          <div className="actions"><Link className="btn" to="/learn/concepts">Read the concepts<span aria-hidden="true"> →</span></Link></div>
        </div></div>
      </div>

      <div className="step scrub" data-step="2" ref={(el) => { stepRefs.current[2] = el }}>
        <div className="pin"><div className="words">
          <p className="kicker"><span>02</span>Design</p>
          <h2 className="headline"><span className="thin">Answer what interviewers ask</span><span className="heavy accent">Every part has a question</span></h2>
          <p className="lead">The interview guides walk through what to clarify, what to estimate and the trade-offs to say out loud. For example, on this system:</p>
          <ul className="qs">
            {['os0', 'topic', 'notifier'].map((id) => (
              <li key={id}><Dot kind={PART_INFO[id].kind} />{STEPS[2].state.labels[id][2]}</li>
            ))}
          </ul>
          <div className="actions"><Link className="btn" to="/learn/interview-questions">Interview guides<span aria-hidden="true"> →</span></Link></div>
        </div></div>
      </div>

      <div className="step scrub" data-step="3" ref={(el) => { stepRefs.current[3] = el }}>
        <div className="pin"><div className="words">
          <p className="kicker"><span>03</span>Solve</p>
          <h2 className="headline"><span className="thin">Solve it, then break it</span><span className="heavy accent">A stress test tells you if it holds</span></h2>
          <p className="lead">Draw your design, code each part and run the tests in your browser. Then submit: the server sends a heavier evening through it and names the part that gives way.</p>
          <p className="verdict" role="note"><span className="chip alert">Doesn’t Scale</span><span className="mono">orders_db</span></p>
          <div className="actions">
            <Link className="btn primary" to="/problems/order-status-updates">Solve Order status updates<span aria-hidden="true"> →</span></Link>
            <Link className="btn" to="/problems">All problems</Link>
          </div>
        </div></div>
      </div>

      {ring && <i className="tap-ring" ref={ringRef} aria-hidden="true" />}
      {card && <PartCard key={card.id} id={card.id} state={state} chapter={view.i} anchor={card.anchor} bySlug={bySlug} onClose={closeCard} />}
    </section>
  )
}
