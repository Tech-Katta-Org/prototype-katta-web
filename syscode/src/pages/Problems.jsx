import { useEffect, useMemo, useRef, useState } from 'react'
import { LearnRow } from '../learn/LearnRow.jsx'
import { Calendar } from '../problems/Calendar.jsx'
import { Companies } from '../problems/Companies.jsx'
import { COMPANIES_TITLE } from '../problems/companies.js'
import { Dropdown, Sheet } from '../problems/Dropdown.jsx'
import { DEFAULTS, LEVELS, SORTS, applyFilters, isPlain, parseFilters, statusesFor, toSearch, topicCounts } from '../problems/filters.js'
import { Row } from '../problems/Row.jsx'
import { TodayStrip } from '../problems/TodayStrip.jsx'
import { lldOffered } from '../problem/mode.js'
import { halfCounts, halfWords, statusOf, useStore } from '../progress.js'
import { href, navigate, onMove, replaceSearch } from '../router.js'
import { Icon } from '../shell/icons.jsx'
import { todaysProblem } from '../today.js'
import { FOLDED, useMedia } from '../useMedia.js'
import { useToday } from '../useToday.js'
import { LoadError, Skeleton } from '../Waiting.jsx'

// Why the address holds the filters: a reload, Back or a shared link keeps the same view
function useFilters() {
  const [filters, setFilters] = useState(() => parseFilters(location.search))
  // pressing "Problems" while here empties the address, and the screen must follow
  useEffect(() => onMove(() => setFilters(parseFilters(location.search))), [])
  const update = (patch) => {
    const next = { ...filters, ...patch }
    setFilters(next)
    replaceSearch(href('/') + toSearch(next))
  }
  return [filters, update]
}

// Why: the solved count at a glance without a line of its own
const Ring = ({ part }) => (
  <svg className="ring" width="16" height="16" viewBox="0 0 36 36" aria-hidden="true">
    <circle cx="18" cy="18" r="15" />
    {part > 0 && <circle cx="18" cy="18" r="15" pathLength="100" strokeDasharray={`${part * 100} 100`} />}
  </svg>
)

// Why: the start screen is a tool: today's problem, topics, one control row and the list
export function Problems() {
  const [filters, update] = useFilters()
  const [allTopics, setAllTopics] = useState(false)
  const data = useStore()
  const { problems, progress, marks } = data
  const today = useToday()
  const topics = useMemo(() => topicCounts(problems), [problems])
  const later = useRef(null)
  const search = useRef(null)
  const folded = useMedia(FOLDED)

  if (data.status !== 'ready')
    return (
      <div className={folded ? 'home folded' : 'home'}>
        <div>
          <h1 className="sr">Problems</h1>
          {data.status === 'error' ? (
            <LoadError error={data.error} code={data.code} />
          ) : (
            <>
              {/* the strip, the topics line and the control row keep their room */}
              <div className={folded ? 'today compact' : 'today'} />
              {/* the cards need no data, so the real row keeps its own room */}
              <LearnRow />
              <div className="gap" />
              <Skeleton rows={10} />
            </>
          )}
        </div>
      </div>
    )

  const daily = todaysProblem(problems, today)
  const rows = applyFilters(problems, filters, data)
  const lld = lldOffered(location.search)
  const statuses = statusesFor(lld)
  const counts = halfCounts(problems, progress)
  const solved = counts.hld

  // a narrowing that the control row does not show is named under it and can be taken off
  const chips = [
    ['status', filters.status && statuses.find(([v]) => v === filters.status)[1]],
    ['diff', filters.diff && LEVELS.find(([v]) => v === filters.diff)[1]],
    ['topic', filters.topic],
    ['company', filters.company],
  ].filter(([, text]) => text)

  // an unmarked row leaves the filtered list, so focus goes to the filter instead of being lost
  const afterMark = filters.later ? (was) => was && later.current.focus() : undefined

  const row = (p, pinned) => (
    <Row key={pinned ? 'today' : p.slug} problem={p} daily={pinned} status={statusOf(p.slug, progress)} halves={lld ? halfWords(p.slug, progress) : ''} marked={marks.has(p.slug)} onMarked={afterMark} />
  )

  const topicButtons = (close) =>
    topics.map(([topic, count]) => (
      <button
        key={topic}
        type="button"
        className="topicbtn"
        aria-pressed={filters.topic === topic}
        onClick={() => {
          update({ topic: filters.topic === topic ? '' : topic })
          close?.()
        }}
      >
        {topic}
        <em>{count}</em>
      </button>
    ))

  // Why variables: folded, these two stand on another line, and the reading order must be the seen order
  const revise = (
    <button ref={later} type="button" className="pill marks" aria-label={folded ? 'Revise later' : undefined} title={folded ? 'Revise later' : undefined} aria-pressed={filters.later} onClick={() => update({ later: !filters.later })}>
      <Icon name="mark" />
      {!folded && 'Revise later'}
      <em>{marks.size}</em>
    </button>
  )
  const count = (
    <span className="count">
      <Ring part={solved / problems.length} />
      {lld ? `HLD ${counts.hld} of ${problems.length}, LLD ${counts.lld} of ${problems.length}` : `${solved}/${problems.length} Solved`}
    </span>
  )

  return (
    <div className={folded ? 'home folded' : 'home'}>
      <div>
        <h1 className="sr">Problems</h1>
        {daily && <TodayStrip problem={daily} day={today} />}
        <LearnRow />
        {!folded && (
          <section className={allTopics ? 'topics all' : 'topics'} aria-labelledby="topics-h">
            {/* the link sits by the heading, so the buttons get the whole line */}
            <div className="sechead">
              <h2 id="topics-h">Problems by Concept</h2>
              <button type="button" className="link" aria-expanded={allTopics} onClick={() => setAllTopics(!allTopics)}>
                {allTopics ? 'Collapse' : 'Expand'}
              </button>
            </div>
            <div className="chips">{topicButtons()}</div>
          </section>
        )}

        <div className="toolbar">
          <label className="search">
            <Icon name="search" />
            <input ref={search} type="search" placeholder="Search problems" aria-label="Search problems" value={filters.q} onChange={(e) => update({ q: e.target.value })} />
          </label>
          <Dropdown id="sortpop" icon="sort" name="Sort" sheet={folded} label="Sort problems" groups={[{ legend: 'Sort by', options: SORTS, value: filters.sort, pick: (sort) => update({ sort }) }]} />
          <Dropdown
            id="filterpop"
            icon="filter"
            name="Filter"
            label="Filter problems"
            sheet={folded}
            on={Boolean(filters.status || filters.diff)}
            groups={[
              { legend: 'Status', options: statuses, value: filters.status, pick: (status) => update({ status }) },
              { legend: 'Difficulty', options: LEVELS, value: filters.diff, pick: (diff) => update({ diff }) },
            ]}
          />
          {!folded && revise}
          {!folded && count}
          <button
            type="button"
            className="round"
            aria-label="Random problem"
            title="Random problem"
            disabled={!rows.length}
            onClick={() => navigate(href(`/problems/${rows[Math.floor(Math.random() * rows.length)].slug}`))}
          >
            <Icon name="shuffle" />
          </button>
        </div>

        {folded && (
          <div className="shelf">
            <Sheet id="conceptpop" name="Concepts" on={Boolean(filters.topic)}>
              {(close) => <div className="chips">{topicButtons(close)}</div>}
            </Sheet>
            <Sheet id="companypop" name="Companies" title={COMPANIES_TITLE} on={Boolean(filters.company)}>
              {(close) => (
                <Companies
                  bare
                  problems={problems}
                  value={filters.company}
                  pick={(company) => {
                    update({ company })
                    close()
                  }}
                />
              )}
            </Sheet>
            {revise}
            <Sheet id="calpop" icon="cal" name="Calendar">
              {() => <Calendar today={today} days={data.days} />}
            </Sheet>
            {count}
          </div>
        )}

        {chips.length > 0 && (
          <div className="filtered">
            {chips.map(([key, text]) => (
              <button
                key={key}
                type="button"
                className="chip"
                aria-label={`Remove filter ${text}`}
                onClick={() => {
                  update({ [key]: '' })
                  search.current.focus()
                }}
              >
                {text}
                <Icon name="x" />
              </button>
            ))}
          </div>
        )}

        <ul className="rows" aria-label="Problems">
          {rows.length > 0 && isPlain(filters) && row(daily, true)}
          {rows.map((p) => row(p, false))}
          {!rows.length && (
            <li className="empty">
              <p>No problem matches these filters.</p>
              <button
                type="button"
                className="pill"
                onClick={() => {
                  update(DEFAULTS)
                  search.current.focus()
                }}
              >
                Clear filters
              </button>
            </li>
          )}
        </ul>
      </div>
      {!folded && (
        <aside className="side">
          <Calendar today={today} days={data.days} />
          <Companies problems={problems} value={filters.company} pick={(company) => update({ company })} />
        </aside>
      )}
    </div>
  )
}
