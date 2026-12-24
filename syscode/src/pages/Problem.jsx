import { useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { DEFAULT_LAYOUT, readLayout, saveLayout } from '../layout.js'
import { CanvasPanel } from '../problem/CanvasPanel.jsx'
import { Drawer } from '../problem/Drawer.jsx'
import { LeftPanel } from '../problem/LeftPanel.jsx'
import { ProblemBar } from '../problem/ProblemBar.jsx'
import { ResultsPanel } from '../problem/ResultsPanel.jsx'
import { Splitter } from '../problem/Splitter.jsx'
import { useStore } from '../progress.js'
import { TopBar } from '../shell/TopBar.jsx'
import { useLoad } from '../useLoad.js'
import { NotFound } from './NotFound.jsx'

// Why one shell for loading, error and ready: the panels are in place from the first paint, so nothing jumps
export function Problem({ slug }) {
  const load = useLoad(() => backend.getProblem(slug), slug)
  const problem = load.data ?? null
  const { problems } = useStore()
  const [layout, setLayout] = useState(readLayout)
  // the panel that fills the screen, if any
  const [full, setFull] = useState(null)
  const [drawer, setDrawer] = useState(false)
  const listButton = useRef(null)
  const missing = load.code === 404

  // the tab and the history list name the problem
  useEffect(() => {
    if (problem) document.title = `${problem.number}. ${problem.title} · syscode`
    if (missing) document.title = 'Page not found · syscode'
  }, [problem, missing])

  // Why: Escape is the way out of full screen for the keyboard
  useEffect(() => {
    if (!full) return
    const leave = (event) => event.key === 'Escape' && !event.defaultPrevented && setFull(null)
    addEventListener('keydown', leave)
    return () => removeEventListener('keydown', leave)
  }, [full])

  if (missing)
    return (
      <>
        <TopBar page="notFound" />
        <div className="page">
          <NotFound />
        </div>
      </>
    )

  const resize = (axis, value) => {
    const next = { ...layout, [axis]: value }
    setLayout(next)
    saveLayout(next)
  }
  const reset = () => {
    setLayout(DEFAULT_LAYOUT)
    saveLayout(DEFAULT_LAYOUT)
    setFull(null)
  }
  const frame = (name) => ({ full: full === name, onFull: () => setFull(full === name ? null : name) })
  const closed = () => {
    setDrawer(false)
    listButton.current?.focus()
  }
  return (
    <div className="work" style={{ '--x': `${layout.x}%`, '--y': layout.y }}>
      <ProblemBar slug={slug} problems={problems} listButton={listButton} openList={() => setDrawer(true)} reset={reset} />
      <div className="panes">
        <LeftPanel load={load} {...frame('left')} />
        <Splitter axis="x" value={layout.x} set={resize} label="Resize problem panel" />
        <div className="rightcol">
          <CanvasPanel problem={problem} {...frame('canvas')} />
          <Splitter axis="y" value={layout.y} set={resize} label="Resize canvas panel" />
          <ResultsPanel problem={problem} {...frame('results')} />
        </div>
      </div>
      {drawer && <Drawer slug={slug} onClose={closed} />}
    </div>
  )
}
