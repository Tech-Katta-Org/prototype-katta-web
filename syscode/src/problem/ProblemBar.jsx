import { account } from '../account.js'
import { Link } from '../Link.jsx'
import { href, navigate } from '../router.js'
import { PHONE, STACKED, useMedia } from '../useMedia.js'
import { Icon, Mark } from '../shell/icons.jsx'
import { LookButton } from '../shell/TopBar.jsx'
import { UserMenu } from '../shell/UserMenu.jsx'
import { Timer } from './Timer.jsx'

// why Run and Submit can be off: a drawing with only its clients has nothing to judge
const WHY_OFF = 'Add a part to your drawing first'

// Why the other word unseen beneath: the button then keeps its width between Run and Stop, and the bar does not jump
const Word = ({ shown, other }) => (
  <span className="word">
    <span>{shown}</span>
    <span aria-hidden="true">{other}</span>
  </span>
)

// Why four: on a phone the panels stood one under another, and a press on "Code" changed a panel two screens further down
export const VIEWS = [['problem', 'Problem'], ['design', 'Design'], ['code', 'Code'], ['result', 'Result']]
export const ViewTabs = ({ at, choose }) => (
  <div className="views" role="group" aria-label="View">
    {VIEWS.map(([id, words]) => (
      <button key={id} type="button" aria-pressed={at === id} onClick={() => choose(id)}>
        {words}
      </button>
    ))}
  </div>
)

// Why its own bar: the workspace needs the way to other problems, Run and Submit, not the site's two places
// `mode` is null until the visit has opened LLD: the bar is then as it has always been
// `names` are the words of the two modes where one Run judges both, as on the new judge's page
// `gateRef` takes the line under the buttons, where the code screen says why LLD is closed
// `contest` puts the way back, the problem's name and the time left where the ways to other problems and the stopwatch are
export function ProblemBar({ slug, problems, listButton, openList, reset, judging, mode, setMode, gateRef, contest, names, notice, views }) {
  const at = problems.findIndex((p) => p.slug === slug)
  const go = (p) => navigate(href(`/problems/${p.slug}`))
  // Why wrapping: the arrows never lead to a dead end
  const step = (by) => go(problems[(at + by + problems.length) % problems.length])
  // any problem but this one
  const random = () => go(problems[(at + 1 + Math.floor(Math.random() * (problems.length - 1))) % problems.length])
  const off = at < 0
  // Why the mode in the words: with two judges on one screen, a button must say which it presses
  const of = mode && !names ? ` ${mode.toUpperCase()}` : ''
  const why = judging.why ?? WHY_OFF
  // Why outside the header when stacked: it stays at the top while the page scrolls, and a sticky part cannot leave its own parent
  const stacked = useMedia(STACKED)
  // a phone's line has no room for the sun or moon, so it moves into the avatar's menu
  const phone = useMedia(PHONE)
  const actions = (
    <div className={mode ? 'actions modes' : 'actions'}>
      {phone && views && <ViewTabs {...views} />}
      {mode && !(phone && views) && (
        <div className="seg mode" role="group" aria-label={names ? "View" : "Mode"}>
          {['hld', 'lld'].map((value) => (
            <button key={value} type="button" aria-pressed={mode === value} onClick={() => setMode(value)}>
              {names?.[value] ?? value.toUpperCase()}
            </button>
          ))}
        </div>
      )}
      {judging.busy ? (
        <button type="button" className="btn run" aria-label="Stop" title="Stop" onClick={judging.stop}>
          <Icon name="stop" />
          {mode && <Word shown="Stop" other={`Run${of}`} />}
        </button>
      ) : (
        <button type="button" className="btn run" aria-label={`Run${of}`} title={judging.can.run ? 'Run (Ctrl/⌘ Enter)' : why} disabled={!judging.can.run} onClick={judging.run}>
          <Icon name="play" />
          {mode && <Word shown={`Run${of}`} other="Stop" />}
        </button>
      )}
      <button type="button" className="btn primary" title={judging.can.submit ? 'Submit (Ctrl/⌘ Shift Enter)' : why} disabled={!judging.can.submit} onClick={judging.submit}>
        <Icon name="up" />
        Submit{of}
      </button>
      {/* Why inside this block: it sticks to the top with the buttons, so the reason is in sight wherever LLD was pressed, and Tab goes on into it */}
      {stacked && <div className="gateslot" ref={gateRef} />}
      {notice && (
        <div className="notsent">
          <span role="alert">{notice.words}</span>
          <button type="button" className="icon" aria-label="Close this message" onClick={notice.close}>
            <Icon name="x" />
          </button>
        </div>
      )}
    </div>
  )
  return (
    <>
      <header className={contest ? 'ptop cbar' : 'ptop'}>
        {contest ? (
          <>
            <button ref={listButton} type="button" className="tbtn" aria-haspopup="dialog" aria-label="Problem list" onClick={openList}>
              <Icon name="list" />
              <span>Problem list</span>
            </button>
            {contest.back}
            <b className="cname">{contest.title}</b>
          </>
        ) : (
          <>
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
          </>
        )}
        {!stacked && actions}
        <div className="grow" />
        {contest ? contest.time : <Timer />}
        {/* Why not when stacked: there are no splitters there, so there is no layout to reset */}
        {!stacked && (
          <button type="button" className="icon" aria-label="Reset layout" title="Reset layout" onClick={reset}>
            <Icon name="layout" />
          </button>
        )}
        {!phone && <LookButton />}
        {account && <account.SignInButton />}
        {/* Why no pages in a contest: the profile lists past notes and submissions */}
        <UserMenu look={phone} pages={!contest} />
      </header>
      {stacked && actions}
    </>
  )
}
