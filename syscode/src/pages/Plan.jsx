import { useMemo } from 'react'
import { Link } from '../Link.jsx'
import { GROUPS, PATH, nextInPlan } from '../plan/plan.js'
import { Row } from '../problems/Row.jsx'
import { lldOffered } from '../problem/mode.js'
import { halfCounts, halfWords, statusOf, useStore } from '../progress.js'
import { Icon } from '../shell/icons.jsx'
import { LoadError, Skeleton } from '../Waiting.jsx'
import { shownNumber } from '../problems/shown.js'

// Why: the same rows in a fixed order, so there is nothing new to learn
export function Plan() {
  const { status, error, code, problems, progress, marks } = useStore()
  // looked up once, so no row searches the whole list
  const byNumber = useMemo(() => new Map(problems.map((p) => [p.number, p])), [problems])
  const ready = status === 'ready'
  const solved = new Set(PATH.filter((n) => byNumber.get(n)?.slug in progress.hldPassed))
  const next = ready ? nextInPlan(solved) : undefined
  const lld = lldOffered(location.search)
  // Why from the plan's own rows: the numbers above and beside each group count what is listed under them
  const counts = (numbers) => halfCounts(numbers.map((n) => byNumber.get(n)).filter(Boolean), progress)
  return (
    <div className="plan">
      <header className="planhead">
        <div>
          <h1>Start here</h1>
          <p>{PATH.length} problems, easy to hard. Each one uses what the one before it taught.</p>
        </div>
        {next && (
          <Link className="btn primary" to={`/problems/${byNumber.get(next).slug}`}>
            <Icon name="play" />
            Continue with {shownNumber(byNumber.get(next))}
          </Link>
        )}
      </header>
      {status === 'error' && <LoadError error={error} code={code} />}
      {status === 'loading' && <Skeleton rows={PATH.length} />}
      {ready && (
        <>
          {!next && <p className="done">You have solved all {PATH.length} problems.</p>}
          <div className="progress">
            {lld ? (
              <span>
                HLD <b>{solved.size}</b> of {PATH.length}, LLD <b>{counts(PATH).lld}</b> of {PATH.length}
              </span>
            ) : (
              <span>
                <b>{solved.size}</b> of {PATH.length} solved
              </span>
            )}
            <i aria-hidden="true">
              {PATH.map((n) => (
                <b key={n} className={solved.has(n) ? 'on' : undefined} />
              ))}
            </i>
          </div>
          {GROUPS.map(([name, numbers]) => (
            <section key={name}>
              <h2>
                {name}
                <span>
                  {lld ? `HLD ${counts(numbers).hld}/${numbers.length}, LLD ${counts(numbers).lld}/${numbers.length}` : `${counts(numbers).hld}/${numbers.length}`}
                </span>
              </h2>
              <ul className="rows path">
                {numbers.map((n) => {
                  const p = byNumber.get(n)
                  return <Row key={n} problem={p} next={n === next} status={statusOf(p.slug, progress)} halves={lld ? halfWords(p.slug, progress) : ''} marked={marks.has(p.slug)} />
                })}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  )
}
