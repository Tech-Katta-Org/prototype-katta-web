import { FullButton, Panel } from './Panel.jsx'

// Why its own component taking `problem`: Run will judge the drawing against this problem and answer here
export function ResultsPanel({ problem, full, onFull }) {
  return (
    <Panel
      kind="results"
      label="Results"
      full={full}
      head={
        <>
          <h2>Results</h2>
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      <div className="soon">{problem && <p>The checks and your result will show here.</p>}</div>
    </Panel>
  )
}
