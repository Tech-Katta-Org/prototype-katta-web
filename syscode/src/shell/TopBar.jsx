import { useEffect, useState } from 'react'
import { account } from '../account.js'
import { TRACKS } from '../learn/tracks.js'
import { Link } from '../Link.jsx'
import { useStore } from '../progress.js'
import { followSystem, toggleLook } from '../look.js'
import { PHONE, useMedia } from '../useMedia.js'
import { Icon, Mark } from './icons.jsx'
import { LearnMenu } from './LearnMenu.jsx'
import { UserMenu } from './UserMenu.jsx'

// the two places of the site; a problem belongs to Problems
const PLACES = [
  ['/', 'Problems', ['problems', 'problem']],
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

// Why: every page shares one bar, so the visitor always has the same way around
export function TopBar({ page, slug }) {
  // a phone's line has no room for the sun or moon, so it moves into the avatar's menu
  const phone = useMedia(PHONE)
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
  )
}
