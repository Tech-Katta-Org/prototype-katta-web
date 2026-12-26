// useLldSend: the "Send a request" panel's state: the request being edited per endpoint, the replies, and whether the data in the worker's world is still
// there. The rules are in send.js; the worker runs main.py (browser.js sendBrowser).
import { useCallback, useEffect, useRef, useState } from 'react'
import { buildSend, endpointKey, exampleRequest, freshNote } from './send.js'
import { isStale, sentOf } from './sent.js'

// Why 10: enough to read back a create and the opens after it, without the page growing with every press
const KEPT = 10
// what a send that got no reply says
const NO_REPLY = {
  stopped: 'Stopped. Python was restarted, so data from earlier sends is gone.',
  timeout: 'Stopped after 30 seconds: look for a loop that never ends. Python was restarted, so data from earlier sends is gone.',
  load: 'Python could not load. Check your connection, then Send again.',
  error: 'The request could not be run. Send again, and tell us if it keeps happening.',
}

// `call` sends a message to the judge's worker; `inputNow` gives the judge's input of the design as it is now; `latest` is a ref to the newest files and canvas text
export const useLldSend = ({ endpoints, call, inputNow, latest }) => {
  const [picked, setPicked] = useState(() => endpointKey(endpoints[0]))
  const [drafts, setDrafts] = useState({})
  const [replies, setReplies] = useState([])
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  // Why refs: `send` must see them without waiting for a render, and a second press while one is out must do nothing
  const running = useRef(false)
  const kept = useRef(null)
  const resetNext = useRef(false)
  const count = useRef(0)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  const endpoint = endpoints.find((e) => endpointKey(e) === picked) || endpoints[0]
  const text = drafts[picked] ?? exampleRequest(endpoint)
  const edit = (value) => setDrafts((d) => ({ ...d, [picked]: value }))
  const restore = () => setDrafts(({ [picked]: gone, ...rest }) => rest)

  const send = useCallback(async () => {
    if (running.current) return
    const { send: request, error } = buildSend(endpoint, text)
    if (error) return setNote(error)
    const input = inputNow()
    if (!input) return setNote('Your files are still being made. Send again in a moment.')
    running.current = true
    setBusy(true)
    setNote('')
    const sent = sentOf(input)
    const reset = resetNext.current
    const n = ++count.current
    const add = (entry) => alive.current && setReplies((list) => [{ n, endpoint: picked, request, sent, ...entry }, ...list].slice(0, KEPT))
    try {
      const reply = await call({ t: 'send', canvas: input.canvas, files: input.files, endpoint: picked, send: request, reset })
      if (reply.ok) {
        const before = Boolean(kept.current)
        const fresh = freshNote({ rebuilt: reply.rebuilt, before, reset, changed: before && isStale(kept.current, latest.current.files, latest.current.canvas) })
        resetNext.current = false
        kept.current = sent
        add({ reply, fresh })
      } else add({ reply, fresh: null })
    } catch (err) {
      // the worker was ended (Stop, the time limit) or never loaded: whatever data it held is gone
      kept.current = null
      add({ reply: null, failed: NO_REPLY[err.kind] || (err.kind === 'compiler' && err.message) || NO_REPLY.error })
    } finally {
      running.current = false
      if (alive.current) setBusy(false)
    }
    return undefined
  }, [endpoint, text, picked, call, inputNow, latest])

  const reset = () => {
    resetNext.current = true
    kept.current = null
    setReplies([])
    setNote('Data reset. The next Send starts with an empty system.')
  }

  return { endpoints, picked, pick: (key) => { setPicked(key); setNote('') }, text, edit, restore, edited: picked in drafts, replies, busy, note, send, reset, kept }
}
