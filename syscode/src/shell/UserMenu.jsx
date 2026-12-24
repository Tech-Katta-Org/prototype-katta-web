import { useEffect, useRef, useState } from 'react'
import { account } from '../account.js'
import { useLook } from '../learn/useLook.js'
import { Link } from '../Link.jsx'
import { followSystem, toggleLook } from '../look.js'
import { Icon } from './icons.jsx'

// the visitor's own pages; the tab names are read by the profile page when it gets its tabs
const ITEMS = [
  ['/profile', 'Profile'],
  ['/profile?tab=later', 'Revise later'],
  ['/profile?tab=notes', 'Notes'],
  ['/profile?tab=subs', 'Submissions'],
]

// Why from the name, else the email: something must stand for the person
const initials = ({ name, email }) => (name || email).split(/\s+/).slice(0, 2).map((word) => word[0]).join('').toUpperCase()

// Why mounted even while the menu is shut: with the bar's button gone, this is what follows the system look
function LookItem({ done }) {
  const dark = useLook() === 'dark'
  // the attribute is watched above, so there is nothing more to tell
  useEffect(() => followSystem(() => {}), [])
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      className="look"
      onClick={() => {
        done()
        toggleLook()
      }}
    >
      {dark ? 'Light mode' : 'Dark mode'}
    </button>
  )
}

// Why its own menu: keyboard users need arrows, Escape and focus back on the button, the same in every browser
// Why `look`: only the top bar of a phone puts the light or dark choice in here
export function UserMenu({ look }) {
  // the item to focus when open, null when closed
  const [at, setAt] = useState(null)
  const button = useRef(null)
  const list = useRef(null)
  const open = at !== null
  // null without an API or when signed out
  const user = account?.user
  const actions = user ? [['Sign out', false], ['Sign out everywhere', true]] : []
  const items = () => list.current.querySelectorAll('[role="menuitem"]')

  // focus moves after the items are on screen
  useEffect(() => {
    if (at !== null) items()[at].focus()
  }, [at])

  // Why: closing from the keyboard or a choice must not drop focus to the top of the page
  const close = () => {
    setAt(null)
    button.current.focus()
  }

  // Why: the arrow, Home, End and Escape keys of the menu button pattern
  const keys = (event) => {
    const count = ITEMS.length + (look ? 1 : 0) + actions.length
    const last = count - 1
    const next = {
      ArrowDown: open ? (at + 1) % count : 0,
      ArrowUp: open ? (at + last) % count : last,
      Home: open ? 0 : null,
      End: open ? last : null,
    }[event.key]
    if (next != null) setAt(next)
    else if (event.key === 'Escape' && open) close()
    // links ignore Space on their own, menu items must not
    else if (event.key === ' ' && event.target.role === 'menuitem') event.target.click()
    else return
    event.preventDefault()
  }

  // Why: Tab or a click elsewhere leaves the menu, so it closes without pulling focus back
  const left = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setAt(null)
  }

  // Why preventDefault on mousedown: Safari does not focus what is clicked, so a press on the button or a link would blur the menu shut before the click lands
  return (
    <div className="user" onKeyDown={keys} onBlur={left} onMouseDown={(event) => event.preventDefault()}>
      <button ref={button} type="button" className="avatar" aria-label="Your pages" aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : setAt(0))}>
        {/* Why initials: Google's picture would be a request to a third party */}
        {user ? <span className="initials">{initials(user)}</span> : <Icon name="person" />}
      </button>
      <div ref={list} className="menu" role="menu" aria-label="Your pages" hidden={!open}>
        {user && (
          <div className="me" role="presentation">
            <b>{user.name}</b>
            <span>{user.email}</span>
          </div>
        )}
        {ITEMS.map(([to, label]) => (
          <Link key={to} to={to} role="menuitem" tabIndex={-1} onClick={close}>
            {label}
          </Link>
        ))}
        {look && <LookItem done={close} />}
        {actions.map(([label, everywhere]) => (
          <button
            key={label}
            type="button"
            role="menuitem"
            tabIndex={-1}
            onClick={() => {
              close()
              account.signOut(everywhere)
            }}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}
