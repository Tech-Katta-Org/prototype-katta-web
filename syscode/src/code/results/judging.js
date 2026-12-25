// Why this store, free of React: what Run, Submit and Stop do in LLD mode is one set of rules, tested in Node with a fake backend and a fake engine.
// A sibling of judge/judging.js, not a general one: here Run's state and the worker belong to renovate's useLld, and only Submit is held here.
import { submitProblem } from '@renovate/judge2/lld/model.js'
import { sentOf } from '@renovate/judge2/lld/sent.js'
import { submitBody } from '@renovate/judge2/lld/submit.js'
import { endNote, failureText } from './words.js'

// `server` is set for a Submit judged on the server, `stage` is its place there: queued or running
const IDLE = { phase: 'idle', outcome: null, failure: null, server: false, stage: null }

// Why its own words: a failed save is not the judge's refusal, and submitErrorText would read its 409 as "finish the HLD"
export const saveErrorText = (error) => {
  // Why the same words as a refused Submit: the session ran out, and whether the save or the send met it first is nothing to the reader
  if (error?.status === 401) return 'Sign in to submit. Your code is kept.'
  if (error?.status === 409) return 'Your code or drawing was changed somewhere else, so nothing was submitted. Choose which copy to keep, then Submit again.'
  const why = typeof error?.error === 'string' ? ` ${error.error}` : ''
  return `Your work could not be saved, so nothing was submitted.${why}`
}

// Why not "Nothing was judged": the server has no way to cancel, so a job that was sent goes on
export const LEFT_WAITING = 'Stopped waiting. The judge still finishes this Submit: reload to see its result.'

// `engine()` gives useLld's newest { doRun, call, stop, inputNow, drawing }; `backend` is read at each press, as it is chosen after start
// `now` is the clock, given by tests
export function createLldJudging({ backend, engine, onSubmitted, now = Date.now }) {
  const listeners = new Set()
  // `last` says which answer the panel shows; `presses` lets it bring that answer into view
  let state = { last: null, asked: false, submit: IDLE, submits: 0, presses: 0, runStamp: null }
  // Why counted here and per kind: "Run 2" must be the second press of Run on this visit, whatever Submit did between
  const tries = { run: 0, submit: 0 }
  // Why a counter: a Submit's answer that arrives after Stop, or after the reader left, is dropped
  let current = 0
  // the newest Run state seen from useLld
  let seen
  // ends the wait for the server's answer; `away` says that the job was sent and goes on without us
  let waiting = null
  let away = false

  const emit = (patch) => {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  }
  const busy = () => state.asked || state.submit.phase === 'running'
  const submitted = (patch) => emit({ submit: { ...state.submit, ...patch } })
  // Why in one place: Stop, leaving and a newer Submit all give up the older wait
  const giveUp = () => {
    current++
    waiting?.abort()
    waiting = null
    away = false
  }
  // Why a new signal for each: an aborted one stays aborted
  const listen = (mine) => {
    waiting = new AbortController()
    return { signal: waiting.signal, onWait: (stage) => mine === current && stage && submitted({ phase: 'running', stage }) }
  }
  // Why even after Stop or with old code: the Submit is stored, so the list and the marks must show it
  const stored = () => {
    emit({ submits: state.submits + 1 })
    onSubmitted()
  }
  // Why no stamp without a number: a result found again after a reload was pressed at a time this visit does not know
  const done = (answer, sent, n) => submitted({ phase: 'done', stage: null, failure: null, outcome: { result: answer.result, sent, saved: answer.saved !== false, earlier: Boolean(answer.earlier), ...(n && !answer.earlier && { stamp: { n, at: now() } }) } })

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    busy,
    // Why `asked` until useLld answers: a second press before the screen redraws must not queue a second Run
    sync(run) {
      if (run === seen) return
      seen = run
      const patch = {}
      if (state.asked !== (run.phase === 'running')) patch.asked = run.phase === 'running'
      // Why stamped when it ends: the time shown is when this answer arrived
      if (run.phase === 'done') patch.runStamp = { n: tries.run, at: now() }
      if (Object.keys(patch).length) emit(patch)
    },
    run() {
      // Why the input first: without it useLld does nothing, and `asked` would never clear
      if (busy() || !engine().inputNow()) return
      tries.run++
      emit({ last: 'run', asked: true, presses: state.presses + 1, submit: state.submit.phase === 'done' ? state.submit : { ...state.submit, phase: 'idle', failure: null } })
      engine().doRun()
    },
    // `save` flushes the files and the drawing; `work` gives the code as it is judged, kept with the row so that it can be opened again
    async submit(slug, save, work) {
      // Why read once: the page swaps the source only before the first screen, and a missing one means Submit is off
      const send = backend.submitLld
      if (busy() || !send) return
      giveUp()
      const mine = current
      const n = ++tries.submit
      const fail = (message) => submitted({ phase: 'failed', stage: null, failure: { message } })
      // Why told apart here: only a source that can find a job again judges on a server
      const server = Boolean(backend.resumeLld)
      emit({ last: 'submit', presses: state.presses + 1, submit: { ...state.submit, phase: 'running', failure: null, server, stage: null, at: null } })
      try {
        await save()
      } catch (error) {
        if (mine === current) fail(saveErrorText(error))
        return
      }
      // stopped while saving: nothing is judged
      if (mine !== current) return
      const input = engine().inputNow()
      if (!input) return fail('Your files are still being made. Submit again in a moment.')
      // Why before sending: the server's limits and the two-clients rule are known here, and a refusal costs one of the day's Submits
      const problem = submitProblem(input)
      if (problem) return fail(`${problem.replace(/\.$/, '')}. Nothing was submitted.`)
      // Why checked inside: a Stop before the run starts would otherwise start a fresh worker and judge, and the pass would be stored
      // `hidden` is given by the browser's own source, and then every test runs (worker.js 'submit'); each test is told to the panel
      const run = (hidden) => (mine === current
        ? engine().call({ t: hidden ? 'submit' : 'run', canvas: input.canvas, files: input.files, ...(hidden && { hidden }) }, (at) => mine === current && submitted({ at }))
        : Promise.reject(Object.assign(new Error(), { kind: 'stopped' })))
      const sent = sentOf(input)
      let answer
      try {
        away = server
        answer = await send(slug, submitBody(input, engine().drawing()), { run, sent, work: work?.(), ...listen(mine) })
      } catch (error) {
        // a worker's failure carries a kind, the server's refusal a status
        if (mine !== current) return
        away = false
        fail(endNote(error?.kind, 'Submit', error) ?? failureText(error))
        return
      }
      stored()
      if (mine !== current) return
      away = false
      // Why the answer's own `sent` first: a job found again was sent with the code of then, which may be unknown
      done(answer, answer.sent === undefined ? sent : answer.sent, n)
    },
    // Why on every open of the code screen: a reload or a return during a Submit must show that job, and never send another
    async resume(slug) {
      if (busy() || !backend.resumeLld) return
      giveUp()
      const mine = current
      const options = listen(mine)
      let shown = false
      const show = () => {
        if (shown || mine !== current) return
        shown = true
        away = true
        emit({ last: 'submit', presses: state.presses + 1, submit: { ...IDLE, outcome: state.submit.outcome, phase: 'running', server: true } })
      }
      let answer
      try {
        answer = await backend.resumeLld(slug, {
          ...options,
          onWait: (stage) => {
            show()
            options.onWait(stage)
          },
        })
      } catch (error) {
        if (mine !== current || !(shown || error.sent)) return
        show()
        away = false
        submitted({ phase: 'failed', stage: null, failure: { message: failureText(error) } })
        return
      }
      // Why cleared: the job the browser remembered may be gone from the server, and the panel must not wait for ever
      if (!answer) {
        if (shown && mine === current) {
          away = false
          submitted({ phase: 'idle', stage: null })
        }
        return
      }
      stored()
      if (mine !== current) return
      away = false
      // Why `last` only if nothing else was asked for: a Run made meanwhile keeps the panel
      if (state.last === null) emit({ last: 'submit', presses: state.presses + 1 })
      done(answer, answer.sent)
    },
    stop() {
      if (state.submit.phase === 'running') {
        const goesOn = away
        giveUp()
        submitted({ phase: 'stopped', stage: null, failure: goesOn ? { message: LEFT_WAITING } : null })
        if (!goesOn) engine().stop()
      } else if (state.asked) engine().stop()
    },
    // Why apart from stop: the reader leaving is no answer to show, and coming back looks for the job again
    leave() {
      const local = state.asked || (state.submit.phase === 'running' && !away)
      giveUp()
      if (state.submit.phase === 'running') submitted({ phase: 'idle', stage: null })
      if (local) engine().stop()
    },
  }
}
