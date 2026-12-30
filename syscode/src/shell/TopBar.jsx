import { useState } from 'react'
import { account } from '../account.js'
import { CONTESTS } from '../contest/flag.js'
import { BUILD } from '../flags.js'
import { TRACKS } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { useStore } from '../progress.js'
import { toggleLook } from '../look.js'
import { PHONE, useMedia } from '../useMedia.js'
import { Icon, Mark } from './icons.jsx'
import { LearnMenu } from './LearnMenu.jsx'
import { UserMenu } from './UserMenu.jsx'

// the places of the site; a problem belongs to Problems
const PLACES = [
  ['/', 'Problems', ['problems', 'problem']],
  ...(BUILD ? [['/build', 'Build', ['build', 'buildProblem']]] : []),
  ['/plan', 'Study plan', ['plan']],
  ...(CONTESTS ? [['/contest', 'Contest', ['contests', 'contest', 'contestRanking']]] : []),
]

// Why: the site opens dark, and this is the way to the light look and back
export function LookButton() {
  // index.html has already set the look, so the button starts from what is on screen
  const [look, setLook] = useState(() => document.documentElement.dataset.look)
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

// Why the first stop of every page: the bar and the filters are dozens of Tab presses. It only moves the focus, so the address and history stay
function SkipLink({ page }) {
  const list = page === 'problems'
  const skip = (event) => {
    event.preventDefault()
    // the first row, or the page itself while there are no rows
    const to = (list && document.querySelector('main .rows a.row')) || document.querySelector('main')
    to.focus()
  }
  return (
    <a className="skip" href="#content" onClick={skip}>
      {list ? 'Skip to problems' : 'Skip to content'}
    </a>
  )
}

// Why: every page shares one bar, so the visitor always has the same way around
export function TopBar({ page, slug }) {
  // a phone's line has no room for the sun or moon, so it moves into the avatar's menu
  const phone = useMedia(PHONE)
  return (
    <>
      <SkipLink page={page} />
      {/* `many`: the extra tab needs the logo's room on a narrow phone (style.css) */}
      <header className={CONTESTS || BUILD ? 'top many' : 'top'}>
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
            {/* shown where the bar has room for all four; else the menu after them is (style.css decides) */}
            {TRACKS.map((track) => (
              <Link key={track.slug} className="learnwide" to={`/learn/${track.slug}`} aria-current={page === 'learn' && slug === track.slug ? 'page' : undefined}>
                {track.title}
              </Link>
            ))}
            <LearnMenu page={page} slug={slug} />
          </nav>
          <div className="grow" />
          <Streak />
          {!phone && <LookButton />}
          {account && <account.SignInButton />}
          <UserMenu look={phone} />
        </div>
      </header>
    </>
  )
}
