import { useEffect, useState } from 'react'
import { Link } from '../Link.jsx'
import { PATH } from '../plan/plan.js'
import { useStore } from '../progress.js'
import { followSystem, toggleLook } from '../look.js'
import { Icon, Mark } from './icons.jsx'
import { UserMenu } from './UserMenu.jsx'

// the two places of the site; a problem belongs to Problems
const PLACES = [
  ['/problems', 'Problems', ['problems', 'problem']],
  ['/plan', 'Study plan', ['plan']],
]

// Why: the sun or moon overrides the system look, and must follow it until then
export function LookButton() {
  // index.html has already set the look, so the button starts from what is on screen
  const [look, setLook] = useState(() => document.documentElement.dataset.look)
  useEffect(() => followSystem(setLook), [])
  const dark = look === 'dark'
  return (
    <button type="button" className="icon" aria-label="Dark mode" aria-pressed={dark} title="Light or dark" onClick={() => setLook(toggleLook())}>
      <Icon name={dark ? 'sun' : 'moon'} />
    </button>
  )
}

// Why only above zero: no streak pressure on someone who has none
function Streak() {
  const days = useStore().streak
  if (!days) return null
  return (
    <span className="streak" title="Day streak">
      <Icon name="flame" />
      <b>{days}</b>
      <span className="sr"> day streak</span>
    </span>
  )
}

// Why from the store: the bar is in the first view, which must not carry the list of problems itself
function StartSolving() {
  const first = useStore().problems.find((p) => p.number === PATH[0])
  return (
    <Link className="btn primary" to={first ? `/problems/${first.slug}` : '/plan'}>
      Start solving
    </Link>
  )
}

// Why: every page shares one bar, so the visitor always has the same way around
export function TopBar({ page, start }) {
  return (
    <header className="top">
      <div className="inner">
        <Link className="brand" to="/">
          <Mark />
          <span>syscode</span>
        </Link>
        <nav aria-label="Main">
          {PLACES.map(([to, label, pages]) => (
            <Link key={to} to={to} aria-current={pages.includes(page) ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="grow" />
        <Streak />
        <LookButton />
        <UserMenu />
        {start && <StartSolving />}
      </div>
    </header>
  )
}
