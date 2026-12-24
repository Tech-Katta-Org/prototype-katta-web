// The results panel of LLD mode. Empty until Run and Submit for LLD exist (step L4), which replaces what is inside and keeps these props:
//   problem, slug          the problem on screen
//   lld                    what renovate's useLld answers, or null until the code is open
//   files                  the reader's files, { language, files, notes }
//   data                   the problem's public code data, or null until the code is open
//   store                  the files store (files.js), for flush() before a Submit
//   onOpen(path, line)     opens a file in the editor at a line
//   onMarks(marks)         marks lines in the editor, [{ path, line, message }]
//   onControls(controls)   what the top bar's Run and Submit call: { run, submit, stop, can, why, busy, submits }
//   hidden, full, onFull   the panel's own
import { FullButton, Panel } from '../problem/Panel.jsx'

export function CodeResults({ hidden, full, onFull }) {
  return (
    <Panel
      kind="results"
      label="Results"
      hidden={hidden}
      full={full}
      head={
        <>
          <h2>Result</h2>
          <div className="grow" />
          <FullButton name="results" full={full} onFull={onFull} />
        </>
      }
    >
      <div className="scroll">
        <p className="quiet">Run checks your code against the visible tests.</p>
      </div>
    </Panel>
  )
}
