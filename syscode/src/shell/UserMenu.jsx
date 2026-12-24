import { useEffect, useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { Icon } from './icons.jsx'

// the visitor's own pages; the tab names are read by the profile page when it gets its tabs
const ITEMS = [
  ['/profile', 'Profile'],
  ['/profile?tab=later', 'Revise later'],
  ['/profile?tab=notes', 'Notes'],
  ['/profile?tab=subs', 'Submissions'],
  ['/about', 'How it works'],
]

// Why its own menu: keyboard users need arrows, Escape and focus back on the button, the same in every browser
export function UserMenu() {
  // the item to focus when open, null when closed
  const [at, setAt] = useState(null)
  const button = useRef(null)
  const list = useRef(null)
  const open = at !== null

  // focus moves after the items are on screen
  useEffect(() => {
    if (at !== null) list.current.children[at].focus()
  }, [at])

  // Why: closing from the keyboard or a choice must not drop focus to the top of the page
  const close = () => {
    setAt(null)
    button.current.focus()
  }

  // Why: the arrow, Home, End and Escape keys of the menu button pattern
  const keys = (event) => {
    const last = ITEMS.length - 1
    const next = {
      ArrowDown: open ? (at + 1) % ITEMS.length : 0,
      ArrowUp: open ? (at + last) % ITEMS.length : last,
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
        <Icon name="person" />
      </button>
      <div ref={list} className="menu" role="menu" aria-label="Your pages" hidden={!open}>
        {ITEMS.map(([to, label]) => (
          <Link key={to} to={to} role="menuitem" tabIndex={-1} onClick={close}>
            {label}
          </Link>
        ))}
      </div>
    </div>
  )
}
