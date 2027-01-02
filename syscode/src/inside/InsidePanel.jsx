// Why this file: one panel for every part. It knows no kind of part: it draws the measures, facts, requests and log that come
import { useEffect, useRef } from 'react'
import { TestChoice } from './InsideBar.jsx'
import { MachineChoice } from './MachineChoice.jsx'
import { Load } from './Load.jsx'
import { Log } from './Log.jsx'
import { ABOUT_WEB_ADDRESS, judgedWords, STATE_WORDS, WEB_ADDRESS } from './read.js'
import { RequestList } from './RequestList.jsx'
import './panel.css'

const TABS = [['load', 'Load'], ['requests', 'Requests'], ['log', 'Log']]

export default function InsidePanel({ inside }) {
  const { test, look } = inside
  const part = test.parts.find((one) => one.name === look.part) ?? test.parts[0]
  // Why by name: in another test the same machine may stand at another place, or not at all; then the whole part shows
  const machine = part.machines.find((one) => one.name === look.machine) ?? null
  const shown = machine ?? part
  const tab = look.tab ?? 'load'
  const title = useRef(null)
  // Why the focus: the panel takes the place of the result, and a keyboard or screen reader must follow it
  useEffect(() => {
    title.current?.focus({ preventScroll: true })
  }, [])
  // Why arrows: the usual keys of a row of tabs
  const keys = (event) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
    if (!step) return
    event.preventDefault()
    const next = TABS[(TABS.findIndex(([key]) => key === tab) + step + TABS.length) % TABS.length][0]
    inside.setLook({ tab: next })
    const row = event.currentTarget
    requestAnimationFrame(() => row.querySelector('[aria-selected=true]')?.focus())
  }
  return (
    <div className="scroll in-panel">
      <div className="in-top">
        <h3 ref={title} tabIndex={-1}>
          Inside {part.name}
        </h3>
        <TestChoice inside={inside} />
      </div>
      <div className="in-parts" role="group" aria-label="Part">
        {test.parts.map((one) => (
          <button key={one.name} type="button" className={`in-chip in-${one.state}`} aria-pressed={one === part} onClick={() => inside.setLook({ part: one.name, machine: null })}>
            <b>{one.name}</b>
            {one.state && <span>{STATE_WORDS[one.state]}</span>}
          </button>
        ))}
      </div>
      {part.name === WEB_ADDRESS && <p className="quiet">{ABOUT_WEB_ADDRESS}</p>}
      {part.machines.length > 0 && <MachineChoice part={part} machine={machine} onChoose={(name) => inside.setLook({ machine: name })} />}
      {shown.says && <p className={`in-says in-${shown.state}`}>{machine ? `${machine.name}: ${machine.says}` : part.says}</p>}
      {!machine && part.first && <p>Try first: {part.first}</p>}
      {test.judged !== null && <p className="quiet">{judgedWords(test)}</p>}
      <div className="in-tabs" role="tablist" aria-label={`Inside ${part.name}${machine ? `, ${machine.name}` : ''}`} onKeyDown={keys}>
        {TABS.map(([key, words]) => (
          <button key={key} type="button" role="tab" id={`in-tab-${key}`} aria-controls="in-view" aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} onClick={() => inside.setLook({ tab: key })}>
            {words}
          </button>
        ))}
      </div>
      {/* keyed by test, part and machine, so pages, filters and "show all" start anew for another one */}
      <div key={`${inside.at} ${part.name} ${machine?.name ?? ''}`} id="in-view" role="tabpanel" aria-labelledby={`in-tab-${tab}`}>
        {tab === 'load' && <Load test={test} part={shown} />}
        {tab === 'requests' && <RequestList test={test} part={part} machine={machine?.name ?? null} chosen={look.request ?? null} onChoose={(request) => inside.setLook({ request })} onPart={(name) => inside.setLook({ part: name, machine: null, tab: 'requests' })} />}
        {tab === 'log' && <Log part={shown} what={machine?.name} />}
      </div>
    </div>
  )
}
