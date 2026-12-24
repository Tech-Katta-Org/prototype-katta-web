import { useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'

// how long typing must pause before a save
const PAUSE = 500

// Why loaded before editing: typing into an empty box must never overwrite a note that is still arriving
function Editor({ slug, saved }) {
  const [text, setText] = useState(saved)
  const [said, setSaid] = useState('')
  // the text that still has to be saved, or null; so nothing is written until the reader types
  const waiting = useRef(null)
  const timer = useRef(null)
  // counts saves, so an older answer never says "Saved" for newer words
  const sent = useRef(0)

  const flush = () => {
    clearTimeout(timer.current)
    const next = waiting.current
    if (next === null) return
    waiting.current = null
    const mine = ++sent.current
    backend.saveNote(slug, next).then(
      () => mine === sent.current && waiting.current === null && setSaid('Saved'),
      (error) => {
        if (mine !== sent.current) return
        // kept, so leaving the box tries again
        waiting.current ??= next
        setSaid(`Not saved. ${error?.error ?? ''}`)
      },
    )
  }
  // Why: leaving the page or the problem must not lose the last words
  useEffect(() => {
    // a copy this browser kept because the account did not take it (remote.js)
    const state = backend.noteState?.(slug)
    if (state === 'send') {
      waiting.current = saved
      flush()
    }
    if (state === 'held') setSaid('Not saved. Your account has a different note. Type here to replace it with this one.')
    addEventListener('pagehide', flush)
    return () => {
      removeEventListener('pagehide', flush)
      flush()
    }
  }, [])
  // Why: the same note may be edited in another tab, and typing here must not bring its old text back; words still being typed here win
  useEffect(
    () =>
      backend.subscribe(() =>
        backend.getNote(slug).then(
          (latest) => waiting.current === null && setText(latest),
          // the box keeps what it shows; the next save reports a real problem
          () => {},
        ),
      ),
    [slug],
  )
  const type = (value) => {
    setText(value)
    setSaid('')
    waiting.current = value
    clearTimeout(timer.current)
    timer.current = setTimeout(flush, PAUSE)
  }
  return (
    <div className="notes">
      <textarea aria-label="Notes for this problem" placeholder="What to remember: the choice you made, what tripped you, what to try next time." value={text} onChange={(e) => type(e.target.value)} onBlur={flush} />
      <p className="saved" role="status">
        {said}
      </p>
    </div>
  )
}

export function Notes({ slug }) {
  const load = useLoad(() => backend.getNote(slug), slug)
  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  return load.status === 'ready' ? <Editor slug={slug} saved={load.data} /> : <p className="quiet">Loading your note.</p>
}
