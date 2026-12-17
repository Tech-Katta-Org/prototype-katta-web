// Shell: the frame every page but the problem page sits in: skip link, fixed header, sidebar (on some pages), the page, the
// footer (on some pages) and the phone tab bar. The problem page gets none of it and keeps its own top bar (FRONTEND.md 3.2).
import { useEffect, useRef } from 'react'
import { Header } from './Header.jsx'
import { Sidebar } from './Sidebar.jsx'
import { Footer } from './Footer.jsx'
import { TabBar } from './TabBar.jsx'
import { frameFor } from './places.js'
import { useSideFold } from './useSideFold.js'

export const Shell = ({ route, children }) => {
  const frame = frameFor(route.name)
  const { folded, toggle } = useSideFold()
  const mainRef = useRef(null)

  // A client-side page change must act like a page load: start at the top and move focus to the page, or a keyboard or
  // screen-reader reader stays on the link they pressed. The first render is skipped (the browser already did this), and a
  // change of the query string alone (a filter) is not a new page, so the key leaves it out.
  const pageKey = `${route.name}:${JSON.stringify(route.params)}`
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    window.scrollTo(0, 0)
    if (mainRef.current) mainRef.current.focus({ preventScroll: true })
  }, [pageKey])

  return (
    <div className={`shell${frame.sidebar ? ' has-side' : ''}${folded ? ' rail' : ''}`}>
      <a className="skip-link" href="#view">Skip to content</a>
      <Header />
      {frame.sidebar && <Sidebar name={route.name} section={route.params.section} slug={route.params.slug} folded={folded} onToggle={toggle} />}
      <main id="view" tabIndex={-1} ref={mainRef}>
        {children}
        {frame.footer && <Footer />}
      </main>
      <TabBar route={route} />
    </div>
  )
}
