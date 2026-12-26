// Why this panel takes everything as props: it knows no worker and no backend, so any state of it can be drawn
import { useEffect, useState } from 'react'
import { FullButton, Panel } from '../../problem/Panel.jsx'
import { STACKED } from '../../useMedia.js'
import { Tabs } from '../../Tabs.jsx'
import { Errors } from './Errors.jsx'
import { Result } from './Result.jsx'
import { Send } from './Send.jsx'
import { countErrors, errorGroups, shownOf } from './words.js'
import '../../problem/results.css'
import './lld-results.css'

// Why ids of their own: HLD's results panel already owns "result", and ids must stay unique
const PANES = ['lld-result', 'lld-errors', 'lld-send']

// what a screen reader is told about the judging on screen
const heard = (shown) => {
  if (shown.busy === 'compiling') return 'Compiling'
  if (shown.busy) return shown.busy === 'loading' ? 'Loading Python' : shown.busy === 'submitting' ? (shown.stage === 'queued' ? 'Waiting in line' : 'Submitting') : 'Running'
  if (shown.outcome && !shown.ended) return `Verdict: ${shown.outcome.result.verdict}`
  return ''
}

// `onOpen(path, line)` opens a file in the editor. `first` picks the tab the panel starts on
export function LldResults({ load, run, submit, runStamp, last, presses, hiddenTests, files, canvas, names, titles, send, onRun, onSubmit, onStop, onOpen, hidden, full, onFull, first = PANES[0], contest }) {
  const [tab, setTab] = useState(first)
  // a press on Run or Submit brings its answer into view
  useEffect(() => {
    if (!presses) return
    setTab(PANES[0])
    // Why on a narrow screen: the panels are stacked, the results are below the editor, and a press on the bar's Run would seem to do nothing
    if (matchMedia(STACKED).matches) document.querySelector('.panel.lld')?.scrollIntoView({ block: 'start' })
  }, [presses])
  const shown = shownOf({ last, run, submit, load, runStamp })
  const groups = errorGroups({ run, submit, replies: send.replies }, files, canvas)
  const errors = countErrors(groups)
  const tabs = [
    { id: PANES[0], text: 'Result', icon: 'play' },
    { id: PANES[1], text: 'Errors', icon: 'x', count: errors || undefined },
    { id: PANES[2], text: 'Send a request', icon: 'up' },
  ]
  const pane = (id) => ({ role: 'tabpanel', id: `pane-${id}`, 'aria-labelledby': `tab-${id}`, className: 'scroll', hidden: tab !== id, tabIndex: 0 })
  const say = { names, files, canvas, onOpen }
  return (
    <Panel
      kind="results lld"
      label="LLD results"
      hidden={hidden}
      full={full}
      head={
        <>
          <Tabs label="LLD results" tabs={tabs} value={tab} onChange={setTab} />
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      {/* always present, so a screen reader hears every new verdict */}
      <p className="sr" role="status">
        {heard(shown)}
      </p>
      {/* Why all three stay mounted: a look at another tab must not close the opened rows or lose a typed request */}
      <div {...pane(PANES[0])}>
        <Result {...say} contest={contest} shown={shown} load={load} titles={titles} hiddenTests={hiddenTests} onRun={onRun} onSubmit={onSubmit} onStop={onStop} />
      </div>
      <div {...pane(PANES[1])}>
        <Errors groups={groups} judged={run.phase === 'done' || Boolean(submit.outcome)} onOpen={onOpen} names={names} />
      </div>
      <div {...pane(PANES[2])}>
        <Send {...say} send={send} load={load} onStop={onStop} />
      </div>
    </Panel>
  )
}
