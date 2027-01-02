// Why this file: the one row of all parts, in the panel and under the verdict. Every machine and every service is one of them, and none is special
import { useEffect, useRef } from 'react'
import { PART_WORDS } from './read.js'

// `chosen`: the part that is shown, or null where none is open yet
export function PartRow({ parts, chosen = null, onChoose }) {
  const row = useRef(null)
  // Why: with forty machines, or on a phone, the chosen one can stand outside the row's own view. Never the page itself.
  // Again when the window changes: a phone that is turned puts the row in another shape
  useEffect(() => {
    const show = () => {
      const [box, on] = [row.current, row.current?.querySelector('[aria-pressed=true]')]
      if (!box || !on) return
      const [out, own] = [box.getBoundingClientRect(), on.getBoundingClientRect()]
      if (own.left < out.left || own.right > out.right) box.scrollLeft += own.left - out.left - 8
      if (own.top < out.top || own.bottom > out.bottom) box.scrollTop += own.top - out.top - 8
    }
    show()
    window.addEventListener('resize', show)
    return () => window.removeEventListener('resize', show)
  }, [chosen])
  // Why one stop for Tab and arrows within: forty machines would be forty presses on the way to the curves
  const keys = (event) => {
    const all = [...row.current.querySelectorAll('button')]
    const at = all.indexOf(event.target)
    const next = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: all.length - 1 }[event.key]
    if (at < 0 || next === undefined) return
    event.preventDefault()
    all[(next + all.length) % all.length].focus()
  }
  return (
    <div ref={row} className="in-parts" role="toolbar" aria-label="Parts" onKeyDown={keys}>
      {parts.map((one, i) => (
        <button key={one.name} type="button" className={`in-chip in-${one.state}`} aria-pressed={chosen === null ? undefined : one === chosen} tabIndex={one === chosen || (chosen === null && i === 0) ? 0 : -1} onClick={() => onChoose(one)}>
          <b>{one.name}</b>
          {one.state && <span>{PART_WORDS[one.state]}</span>}
        </button>
      ))}
    </div>
  )
}
