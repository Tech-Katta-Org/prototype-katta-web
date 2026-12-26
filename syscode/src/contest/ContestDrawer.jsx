// Why a drawer of its own on the normal drawer's mechanism: inside a contest the list holds this contest's problems and ranking, nothing else
import { useRef, useState } from 'react'
import { Link } from '../Link.jsx'
import { SideDialog } from '../problem/SideDialog.jsx'
import { Icon } from '../shell/icons.jsx'
import { Tabs } from '../Tabs.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { planRanking } from './clock.js'
import { RankRows } from './RankRows.jsx'
import { segments, topRows } from './rows.js'
import { useFeed } from './useFeed.js'
import { halfState } from './words.js'
import './drawer.css'

// Why two tabs: what to solve next, and where one stands
const TABS = [
  { id: 'problems', text: 'Problems' },
  { id: 'ranking', text: 'Ranking' },
]
// Why ten: a glance inside the workspace; the full table is a page
const TOP = 10

// Why mounted only with its tab: the ranking is asked for only while it is looked at
function DrawerRanking({ api, id, close }) {
  const { data, error, reload } = useFeed(() => api.ranking(id, 1), planRanking, id)
  if (!data) return error ? <LoadError code={error.status} error={error.error} retry={reload} /> : <Skeleton rows={6} />
  const { top, extra } = topRows(data, TOP)
  return (
    <>
      {data.total === 0 ? <p>Nobody is ranked yet.</p> : <RankRows rows={extra ? [...top, extra] : top} label="Top of the ranking" />}
      <p>
        <Link className="link" to={`/contest/${id}/ranking`} onClick={close}>
          Full ranking
        </Link>
      </p>
    </>
  )
}

// Why the state words and the title together: the link's name says where it goes and how that problem stands
function Problems({ id, slug, problems, run, close }) {
  return (
    <ol>
      {problems.map((p, i) => (
        <li key={p.slug}>
          <Link to={`/contest/${id}/${p.slug}`} aria-current={p.slug === slug ? 'page' : undefined} onClick={close}>
            <b>
              Q{i + 1}. {p.title}
            </b>
            <span className={p.difficulty}>{p.difficulty}</span>
            <span className="dhalves">
              {['hld', 'lld'].map((half) => {
                const state = halfState(half, p.own[run])
                return (
                  <span key={half}>
                    {half.toUpperCase()} {p[half]} points{state && `, ${state.text}`}
                  </span>
                )
              })}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )
}

// `kind` is the run on screen ('live' or 'virtual'); `run` which of the problem's states is this run's, null when unknown (a newer run is going);
// `mine` is the run's points from the server
export function ContestDrawer({ api, id, title, slug, problems, kind, run, mine, onClose }) {
  const [tab, setTab] = useState('problems')
  const first = useRef(null)
  const bar = segments(problems, run)
  return (
    <SideDialog labelledby="cdrawer-h" onClose={onClose} focus={first}>
      {(close) => (
        <div className="dinner cdrawer">
          <div className="dhead">
            <h2 id="cdrawer-h">{title}</h2>
            <button ref={first} type="button" className="icon" aria-label="Close problem list" onClick={close}>
              <Icon name="x" />
            </button>
          </div>
          <p>
            <span className="kind">{kind === 'virtual' ? 'Virtual contest' : 'Live'}</span> {mine !== null && <b>{mine} points</b>}
          </p>
          {/* Why one label: the pieces are a picture of the count, which is said in words. Why not without `run`: the count is unknown, not 0 */}
          {run && (
            <div className="segments" role="img" aria-label={`${bar.filter((s) => s.filled).length} of ${bar.length} halves solved`}>
              {bar.map((s) => (
                <span key={s.key} className={s.filled ? 'filled' : undefined} />
              ))}
            </div>
          )}
          <Tabs label="Contest" tabs={TABS} value={tab} onChange={setTab} />
          <div role="tabpanel" id={`pane-${tab}`} aria-labelledby={`tab-${tab}`} className="dpane">
            {tab === 'problems' ? <Problems id={id} slug={slug} problems={problems} run={run} close={close} /> : <DrawerRanking api={api} id={id} close={close} />}
          </div>
          <Link className="link" to={`/contest/${id}`} onClick={close}>
            Back to the contest
          </Link>
        </div>
      )}
    </SideDialog>
  )
}
