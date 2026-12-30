import { Link } from '../Link.jsx'
import { Icon } from '../shell/icons.jsx'
import { BUILD_PROBLEMS } from './problems.js'
import { readPassed } from '../backend/designs.js'
import './build.css'

export function BuildList() {
  const passed = readPassed()
  return (
    <div className="buildlist">
      <h1>Build</h1>
      <p className="lead">Write a design and we really run it: thousands of customers use it on a copy of AWS while machines stop, messages come twice and services go away. You see what broke, how fast it was and what it costs.</p>
      <ul>
        {BUILD_PROBLEMS.map((p) => (
          <li key={p.slug}>
            <Link to={`/build/${p.slug}`}>
              <b>{p.title}</b>
              <span className="about">{p.about}</span>
              <span className={`level ${{ Easy: 'easy', 'Med.': 'med', Hard: 'hard' }[p.level]}`}>{p.level}</span>
              {passed.includes(p.slug) && (
                <span className="done">
                  <Icon name="check" />
                  Passed
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
