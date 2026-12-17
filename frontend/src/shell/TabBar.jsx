// TabBar: the phone's bottom bar (below 760 px; CSS hides it above), replacing the sidebar: Home, Learn, Solve, You
// (FRONTEND.md 3.2). Fixed at the bottom with the safe-area inset so the home indicator never covers it.
import { Link } from '../router.js'
import { Icon } from './icons.jsx'
import { TAB_NAV, navPlace } from './places.js'

export const TabBar = ({ route }) => {
  const here = navPlace(route)
  return (
    <nav className="tabbar" aria-label="Main">
      {TAB_NAV.map((n) => (
        <Link key={n.place} to={n.path} aria-current={here === n.place ? 'page' : undefined}>
          <Icon name={n.icon} size={22} />
          <span>{n.label}</span>
        </Link>
      ))}
    </nav>
  )
}
