// Why this file: what stands beside a lesson's text: the problem that uses it, and the way to each part of the page
import { useEffect, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { LABS_OPEN } from './labs.js'

// the parts of every lesson, by the ids of their headings
const PARTS = [
  ['steps-h', 'The lesson'],
  ['qc-h', 'Quick check'],
  ...(LABS_OPEN ? [['try-h', 'Change it yourself']] : []),
  ['end-h', 'The idea to keep'],
]
// a part counts as being read once its heading is this near the top, in px: the top bar and some air
const READING_LINE = 160

// Why by hand and not the address: a # in the address would count as a move and send the focus to the top of the page
function jump(event) {
  event.preventDefault()
  const heading = document.getElementById(event.currentTarget.hash.slice(1))
  heading.tabIndex = -1
  heading.focus({ preventScroll: true })
  heading.scrollIntoView({ block: 'start' })
}

// Why kept here: a scroll then redraws this small list only, not the lesson with its drawings
export function OnThisPage() {
  const [at, setAt] = useState(PARTS[0][0])
  useEffect(() => {
    const read = () => {
      // the last part can be too short to reach the line, so the foot of the page counts as reaching it
      const foot = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
      const passed = PARTS.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top < READING_LINE)
      setAt((foot ? PARTS.at(-1) : (passed.at(-1) ?? PARTS[0]))[0])
    }
    read()
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [])
  return (
    <ul className="lparts">
      {PARTS.map(([id, name]) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={id === at ? 'location' : undefined} onClick={jump}>
            {name}
          </a>
        </li>
      ))}
    </ul>
  )
}

// `problem` is null until it is loaded, and stays so when it cannot be
export function UsedIn({ slug, problem }) {
  return (
    <section className="lused" aria-label="Problems that use this">
      <p>Used in</p>
      <Link to={`/problems/${slug}`}>
        <i aria-hidden="true">
          <Icon name="layout" />
        </i>
        <span>
          <b>{problem?.title ?? 'Open the problem'}</b>
          {problem?.difficulty && <small>{problem.difficulty}</small>}
        </span>
      </Link>
    </section>
  )
}

export function LessonAside({ slug, problem }) {
  return (
    <aside className="laside" aria-label="About this lesson">
      <UsedIn slug={slug} problem={problem} />
      <nav aria-labelledby="onpage-h">
        <h2 id="onpage-h">On this page</h2>
        <OnThisPage />
      </nav>
    </aside>
  )
}
