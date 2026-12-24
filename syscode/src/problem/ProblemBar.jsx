import { account } from '../account.js'
import { Link } from '../Link.jsx'
import { href, navigate } from '../router.js'
import { Icon, Mark } from '../shell/icons.jsx'
import { LookButton } from '../shell/TopBar.jsx'
import { UserMenu } from '../shell/UserMenu.jsx'
import { Timer } from './Timer.jsx'

// why Run and Submit can be off: a drawing with only its clients has nothing to judge
const WHY_OFF = 'Add a part to your drawing first'

// Why its own bar: the workspace needs the way to other problems, Run and Submit, not the site's two places
export function ProblemBar({ slug, problems, listButton, openList, reset, judging }) {
  const at = problems.findIndex((p) => p.slug === slug)
  const go = (p) => navigate(href(`/problems/${p.slug}`))
  // Why wrapping: the arrows never lead to a dead end
  const step = (by) => go(problems[(at + by + problems.length) % problems.length])
  // any problem but this one
  const random = () => go(problems[(at + 1 + Math.floor(Math.random() * (problems.length - 1))) % problems.length])
  const off = at < 0
  return (
    <header className="ptop">
      <Link className="brand" to="/" aria-label="syscode, problem list page">
        <Mark />
      </Link>
      <button ref={listButton} type="button" className="tbtn" aria-haspopup="dialog" onClick={openList}>
        <Icon name="list" />
        <span>Problem list</span>
      </button>
      <button type="button" className="icon" aria-label="Previous problem" title="Previous problem" disabled={off} onClick={() => step(-1)}>
        <Icon name="left" />
      </button>
      <button type="button" className="icon" aria-label="Next problem" title="Next problem" disabled={off} onClick={() => step(1)}>
        <Icon name="right" />
      </button>
      <button type="button" className="icon" aria-label="Random problem" title="Random problem" disabled={off} onClick={random}>
        <Icon name="shuffle" />
      </button>
      <div className="actions">
        {judging.busy ? (
          <button type="button" className="btn" aria-label="Stop" title="Stop" onClick={judging.stop}>
            <Icon name="stop" />
          </button>
        ) : (
          <button type="button" className="btn" aria-label="Run" title={judging.can ? 'Run (Ctrl/⌘ Enter)' : WHY_OFF} disabled={!judging.can} onClick={judging.run}>
            <Icon name="play" />
          </button>
        )}
        <button type="button" className="btn primary" title={judging.can ? 'Submit (Ctrl/⌘ Shift Enter)' : WHY_OFF} disabled={!judging.can} onClick={judging.submit}>
          <Icon name="up" />
          Submit
        </button>
      </div>
      <div className="grow" />
      <Timer />
      <button type="button" className="icon" aria-label="Reset layout" title="Reset layout" onClick={reset}>
        <Icon name="layout" />
      </button>
      <LookButton />
      {account && <account.SignInButton />}
      <UserMenu />
    </header>
  )
}
