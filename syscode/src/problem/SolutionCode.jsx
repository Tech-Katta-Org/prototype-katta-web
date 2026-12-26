// Why this file: the solution's code in LLD mode, one file at a time, read only, in the same editor as the reader's own code.
// A chunk of its own, so nothing of it is downloaded until a solution is opened in that mode
import { Suspense, useRef, useState } from 'react'
import { CppEditor, Editor } from '../code/editors.js'
import '../code/code.css'

// Why by the ending: a solution's files are bare names, without the part folder of the reader's own files
const SYNTAX = { py: 'python', cpp: 'cpp', h: 'cpp', yaml: 'yaml', sql: 'sql', cql: 'sql' }
// Why one list for none: the editor redraws its marks when the list changes identity
const NO_MARKS = []

export default function SolutionCode({ files }) {
  const [open, setOpen] = useState(files[0].name)
  const complete = useRef(null)
  const file = files.find((f) => f.name === open) ?? files[0]
  // Why by the whole list and not by the open file: changing editors between two files would lose their folds
  const Shown = files.some((f) => f.name.endsWith('.cpp')) ? CppEditor : Editor
  return (
    <section className="solcode">
      <h3>Code</h3>
      {/* Why all names on screen: the reader sees at once how many parts have code */}
      <div className="codefiles" role="group" aria-label="Code files">
        {files.map(({ name, label = name }) => (
          <button key={name} type="button" className="tbtn" aria-pressed={name === file.name} onClick={() => setOpen(name)}>
            {label}
          </button>
        ))}
      </div>
      <div className="codebox">
        <Suspense fallback={null}>
          <Shown path={file.name} value={file.code} syntax={SYNTAX[file.name.split('.').pop()] ?? 'python'} readOnly label={`Code of ${file.label ?? file.name}`} describedBy="" onChange={() => {}} complete={complete} marks={NO_MARKS} />
        </Suspense>
      </div>
    </section>
  )
}
