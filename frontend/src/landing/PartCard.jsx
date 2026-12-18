// PartCard: the card that opens when a part is tapped, in 3D or 2D (FRONTEND.md 3.3): its name, what it does, "Now" (its state in this step),
// "Interviewers ask" (one question) and "Learn it" when a matching article exists. It is rendered into <body> so it sits above the words, the header
// and the phone tab bar instead of inside the 3D layer beneath them.
import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '../router.js'
import { lessonPath } from '../learn/sections.js'
import { pastelOf } from '../world/palette.js'
import { FULL, PART_INFO, askOf, kindOf, nowOf } from './system.js'
import { CLOSE_AFTER_SCROLL, articleFor, cardPosition } from './card.js'
import { uiScale } from '../scale.js'

export const PartCard = ({ id, step, anchor, articles, onClose }) => {
  const ref = useRef(null)
  // Escape closes (keyboard readers have no other way out of a floating card), and focus moves into the card so a keyboard reader who opened it
  // from a 2D part is not left behind it.
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    const y = window.scrollY
    const onScroll = () => Math.abs(window.scrollY - y) > CLOSE_AFTER_SCROLL && onClose()
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    if (ref.current) ref.current.focus({ preventScroll: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
    }
  }, [id, onClose])

  const part = FULL.parts[id]
  const kind = kindOf(id)
  if (!part || !PART_INFO[kind]) return null
  const info = PART_INFO[kind]
  const now = nowOf(step, id)
  const ask = askOf(step, id)
  const article = articleFor(kind, articles)
  const pos = cardPosition(anchor, window.innerWidth, window.innerHeight, uiScale())
  return createPortal(
    <div ref={ref} tabIndex={-1} className={`part-card${pos ? '' : ' sheet'}`} style={pos || undefined} role="dialog" aria-label={`${part.name}: what it does`}>
      <button type="button" className="pc-x" aria-label="Close" onClick={onClose}>×</button>
      <p className="pc-name"><i className="pdot" style={{ '--c': `var(--${pastelOf(kind)})` }} aria-hidden="true" />{part.name}</p>
      <p className="pc-what">{info.what}</p>
      {now && <p className="pc-now"><span className="mono">Now</span> {now}</p>}
      {ask && <p className="pc-now"><span className="mono">Interviewers ask</span> {ask}</p>}
      {article && <Link className="pc-go" to={lessonPath(article)} onClick={onClose}>Learn it: {article.title} →</Link>}
    </div>,
    document.body,
  )
}
