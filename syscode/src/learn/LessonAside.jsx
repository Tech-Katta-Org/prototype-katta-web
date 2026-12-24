// Why this file: what stands beside the text: the problems that use it, and the way to each part of the page
import { useEffect, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'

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

// Why kept here: a scroll then redraws this small list only, not the whole page with its drawings
// `parts` is [[id of a heading, its name]], and must be the same array between renders
export function OnThisPage({ parts }) {
  const [at, setAt] = useState(parts[0]?.[0])
  useEffect(() => {
    const read = () => {
      // the last part can be too short to reach the line, so the foot of the page counts as reaching it
      const foot = innerHeight + scrollY >= document.documentElement.scrollHeight - 2
      const passed = parts.filter(([id]) => document.getElementById(id)?.getBoundingClientRect().top < READING_LINE)
      setAt((foot ? parts.at(-1) : (passed.at(-1) ?? parts[0]))?.[0])
    }
    read()
    addEventListener('scroll', read, { passive: true })
    return () => removeEventListener('scroll', read)
  }, [parts])
  return (
    <ul className="lparts">
      {parts.map(([id, name]) => (
        <li key={id}>
          <a href={`#${id}`} aria-current={id === at ? 'location' : undefined} onClick={jump}>
            {name}
          </a>
        </li>
      ))}
    </ul>
  )
}

// `problems` is [{ slug, title, difficulty }]. Why no card when it is empty: an empty "Used in" would say something is missing
export function UsedIn({ problems }) {
  if (!problems.length) return null
  return (
    <section className="lused" aria-label="Problems that use this">
      <p>Used in</p>
      <ul>
        {problems.map(({ slug, title, difficulty }) => (
          <li key={slug}>
            <Link to={`/problems/${slug}`}>
              <i aria-hidden="true">
                <Icon name="layout" />
              </i>
              <span>
                <b>{title}</b>
                {difficulty && <small>{difficulty}</small>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function LessonAside({ parts, problems }) {
  return (
    <aside className="laside" aria-label="About this article">
      <UsedIn problems={problems} />
      {parts.length > 0 && (
        <nav aria-labelledby="onpage-h">
          <h2 id="onpage-h">On this page</h2>
          <OnThisPage parts={parts} />
        </nav>
      )}
    </aside>
  )
}
