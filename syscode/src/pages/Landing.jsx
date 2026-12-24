// Why: the text is ordinary HTML, complete by itself; the 3D design behind it is an extra that loads after
import { useEffect, useRef, useState } from 'react'
import { evaluate, NONE } from '../landing/demo.js'
import { makeScroll } from '../landing/scroll.js'
import { Hero, Levels, Turn } from '../landing/stops.jsx'
import '../landing/landing.css'

export function Landing() {
  const root = useRef(null)
  const host = useRef(null)
  const scene = useRef(null)
  // Why flat at once for reduced motion: a scene that only jumps from view to view adds nothing
  const [flat, setFlat] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [test, setTest] = useState(null)
  const [fixed, setFixed] = useState(NONE)
  const result = evaluate(test, fixed)
  const demo = useRef(result.d)
  demo.current = result.d

  useEffect(() => {
    let gone = false
    const scroll = makeScroll(root.current)
    // Why here: Back from a problem returns to the place one left, once the page has its height again
    if (history.state?.y) scrollTo(0, history.state.y)
    const follow = () => {
      scroll.fade(flat)
      scene.current?.wake()
    }
    const resize = () => {
      scroll.measure()
      follow()
    }
    addEventListener('scroll', follow, { passive: true })
    addEventListener('resize', resize)
    follow()
    if (!flat) {
      import('../landing/scene.js').then(({ createScene }) => {
        if (gone) return
        scene.current = createScene(host.current, scroll, () => setFlat(true))
        if (!scene.current) return setFlat(true)
        scene.current.setDemo(demo.current)
      }).catch(() => !gone && setFlat(true))
    }
    return () => {
      gone = true
      removeEventListener('scroll', follow)
      removeEventListener('resize', resize)
      scene.current?.destroy()
      scene.current = null
      scroll.destroy()
    }
  }, [flat])

  useEffect(() => scene.current?.setDemo(result.d), [test, fixed])

  const stops = [
    <Hero test={test} result={result} fixedAny={Object.values(fixed).some(Boolean)} onTest={setTest} onFix={() => setFixed({ ...fixed, [test]: true })} onReset={() => (setFixed(NONE), setTest(null))} />,
    <Levels />,
    <Turn />,
  ]
  return (
    <div ref={root} className={flat ? 'l-root flat' : 'l-root'}>
      <div ref={host} className="world" aria-hidden="true" />
      {stops.map((stop, i) => (
        <section key={i} className={`l-stop s${i}`}>
          <div className={i ? 'l-hold' : 'l-hold live'}>{stop}</div>
        </section>
      ))}
    </div>
  )
}
