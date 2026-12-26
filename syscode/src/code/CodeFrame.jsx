// Why a component of its own at the top level: the gate, the loading words and the editor share one frame, and a frame made inside a render would remount the editor
import { FullButton, Panel } from '../problem/Panel.jsx'

export const CodeFrame = ({ hidden, full, onFull, picker, children }) => (
  <Panel
    kind="code"
    label="Code"
    hidden={hidden}
    full={full}
    head={
      <>
        <h2>Code</h2>
        {picker}
        <div className="grow" />
        <FullButton name="code" full={full} onFull={onFull} />
      </>
    }
  >
    {children}
  </Panel>
)
