// Why this file: a lesson's words, read down the page like an article, each with the drawing it talks about under it
import { useEffect, useRef, useState } from 'react'
import { Rich } from '../problem/Rich.jsx'
import { LessonStage } from './LessonStage.jsx'

// Why constants: the stage redraws when these change, and a new empty object per render would look like a change
const NONE = Object.freeze({})
const NO_IDS = Object.freeze([])
// a drawing is made this far before it scrolls into view, so the reader does not see it start
const AHEAD = '300px 0px'

// Why only near the screen: browsers cap live 3D views, and one lesson can have six drawings and a board
function Figure({ doc, step }) {
  const box = useRef(null)
  const [near, setNear] = useState(false)
  useEffect(() => {
    const seen = new IntersectionObserver((entries) => setNear(entries.at(-1).isIntersecting), { rootMargin: AHEAD })
    seen.observe(box.current)
    return () => seen.disconnect()
  }, [])
  return (
    <figure className="lfig" ref={box}>
      {near && <LessonStage doc={doc} notes={step.notes ?? NONE} bad={step.bad ?? NO_IDS} />}
    </figure>
  )
}

// Why some have none: the drawing just above already shows it, and this step marks nothing new on it
const drawn = (step, before) => step.draw !== before?.draw || step.notes || step.bad

export function LessonText({ lesson }) {
  return (
    <section className="ltext" aria-labelledby="steps-h">
      {/* unseen: the first words say it, but the list beside it and a screen reader need a heading to go to */}
      <h2 id="steps-h" className="sr">
        The lesson
      </h2>
      {lesson.steps.map((step, at) => (
        <div key={at}>
          {step.text.map((text) => (
            <p key={text}>
              <Rich text={text} />
            </p>
          ))}
          {drawn(step, lesson.steps[at - 1]) && <Figure doc={lesson.drawings[step.draw]} step={step} />}
        </div>
      ))}
    </section>
  )
}
