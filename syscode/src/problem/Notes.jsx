import { useEffect, useRef, useState } from 'react'
import * as backend from '../backend/index.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'

// how long typing must pause before a save
const PAUSE = 500

// { account } when the account has a different, newer note than this browser's copy, else null
const heldNote = (slug) => {
  const state = backend.noteState?.(slug)
  return state?.account === undefined ? null : state
}

// Why loaded before editing: typing into an empty box must never overwrite a note that is still arriving
export function Editor({ slug, saved }) {
  const [text, setText] = useState(saved)
  const [said, setSaid] = useState('')
  // Why the box is read-only while this is set: one key must not send the old text over the account's note
  const [held, setHeld] = useState(() => heldNote(slug))
  const box = useRef(null)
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
    if (backend.noteState?.(slug) === 'send') {
      waiting.current = saved
      flush()
    }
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
          (latest) => {
            if (waiting.current !== null) return
            setText(latest)
            setHeld(heldNote(slug))
          },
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
  // Why focus moves to the box: the pressed button goes away, and a keyboard reader would be left nowhere
  const chosen = () => {
    setHeld(null)
    box.current.focus()
  }
  const useAccount = () => {
    backend.dropNote(slug)
    setText(held.account)
    chosen()
  }
  const keepThis = () => {
    waiting.current = text
    flush()
    chosen()
  }
  return (
    <div className="notes">
      {held && (
        <>
          {/* Why the drawing conflict's look: it is the same kind of choice */}
          <div className="conflict" role="alert">
            <span>Your account has a different note.</span>
            <button type="button" className="tbtn" onClick={useAccount}>
              Use the account’s note
            </button>
            <button type="button" className="tbtn" onClick={keepThis}>
              Keep this one
            </button>
          </div>
          <p className="quiet">In your account:</p>
          <textarea aria-label="The note in your account" placeholder="The note in your account is empty." value={held.account} readOnly />
          <p className="quiet">In this browser, not saved:</p>
        </>
      )}
      <textarea ref={box} readOnly={held !== null} aria-label="Notes for this problem" placeholder="What to remember: the choice you made, what tripped you, what to try next time." value={text} onChange={(e) => type(e.target.value)} onBlur={flush} />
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
