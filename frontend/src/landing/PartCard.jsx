// PartCard: what a tap on a part opens (FRONTEND.md 3.3): its name, what it does, "Now:" its state in this step, "Interviewers ask" one
// question, and "Learn it" when the content has an article for it. A dialog, not a tooltip, so a keyboard or screen-reader reader gets the same.
import { useEffect, useRef } from 'react'
import { Link } from '../router.js'
import { lessonPath } from '../learn/sections.js'
import { splitTitle } from '../learn/order.js'
import { PART_INFO, askOf, learnTarget, nowOf, toneOf } from './system.js'

export const PartCard = ({ id, state, chapter, anchor, bySlug, onClose }) => {
  const ref = useRef(null)
  const info = PART_INFO[id]
  const now = nowOf(state, id, chapter)
  const learn = learnTarget(id, bySlug, lessonPath)
  const tone = toneOf(state, id)

  // Focus moves into the card when it opens, so a keyboard or screen-reader reader lands on it (the 3D itself cannot hold focus), and Escape closes it.
  // The browser returns focus to the control that opened it (a legend chip or a part of the 2D figure); handled once, here, for every part.
  useEffect(() => {
    ref.current?.focus({ preventScroll: true })
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id, onClose])

  // wide screens: beside the part, kept inside the window; phones (or when the part has no position yet, as while the poster shows): a sheet above the tab bar
  const sheet = window.innerWidth <= 760 || !anchor
  const style = sheet ? undefined : { left: Math.min(Math.max(anchor[0] + 24, 16), window.innerWidth - 316), top: Math.min(Math.max(anchor[1] - 60, 16), window.innerHeight - 300) }

  return (
    <div className={`part-card${sheet ? ' sheet' : ''}`} style={style} role="dialog" aria-label={`${info.name}: what it does`} tabIndex={-1} ref={ref}>
      <button type="button" className="pc-x" aria-label="Close" onClick={onClose}>×</button>
      <p className="pc-name"><i className="pdot" style={{ '--c': `var(--k-${info.kind})` }} aria-hidden="true" />{info.name}</p>
      <p className="pc-what">{info.what}</p>
      {now && <p className={`pc-now ${tone}`}><span className="mono">Now</span>{now}</p>}
      <p className="pc-now"><span className="mono">Interviewers ask</span>{askOf(state, id)}</p>
      {learn && <Link className="pc-go" to={learn.to}>Learn it: {splitTitle(learn.title)[0]} →</Link>}
    </div>
  )
}
