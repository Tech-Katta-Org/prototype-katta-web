import { FullButton, Panel } from './Panel.jsx'

// Why its own component taking `problem`: the next step draws the parts of this problem here
export function CanvasPanel({ problem, full, onFull }) {
  return (
    <Panel
      kind="canvas"
      label="Design"
      full={full}
      head={
        <>
          <h2>Design</h2>
          <div className="grow" />
          <FullButton name="design" full={full} onFull={onFull} />
        </>
      }
    >
      <div className="soon">{problem && <p>The canvas, where you will draw your design, comes here.</p>}</div>
    </Panel>
  )
}
