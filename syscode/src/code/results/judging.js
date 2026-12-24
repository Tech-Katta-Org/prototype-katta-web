// Why this store, free of React: what Run, Submit and Stop do in LLD mode is one set of rules, tested in Node with a fake backend and a fake engine.
// A sibling of judge/judging.js, not a general one: here Run's state and the worker belong to renovate's useLld, and only Submit is held here.
import { submitProblem } from '@renovate/judge2/lld/model.js'
import { sentOf } from '@renovate/judge2/lld/sent.js'
import { submitBody, submitErrorText } from '@renovate/judge2/lld/submit.js'
import { endNote } from './words.js'

const IDLE = { phase: 'idle', outcome: null, failure: null }

// Why its own words: a failed save is not the judge's refusal, and submitErrorText would read its 409 as "finish the HLD"
export const saveErrorText = (error) => {
  if (error?.status === 409) return 'Your code or drawing was changed somewhere else, so nothing was submitted. Choose which copy to keep, then Submit again.'
  const why = typeof error?.error === 'string' ? ` ${error.error}` : ''
  return `Your work could not be saved, so nothing was submitted.${why}`
}

// `engine()` gives useLld's newest { doRun, call, stop, inputNow, drawing }; `backend` is read at each press, as it is chosen after start
export function createLldJudging({ backend, engine, onSubmitted }) {
  const listeners = new Set()
  // `last` says which answer the panel shows; `presses` lets it bring that answer into view
  let state = { last: null, asked: false, submit: IDLE, submits: 0, presses: 0 }
  // Why a counter: a Submit's answer that arrives after Stop, or after the reader left, is dropped
  let current = 0
  // the newest Run state seen from useLld
  let seen

  const emit = (patch) => {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  }
  const busy = () => state.asked || state.submit.phase === 'running'
  const submitted = (patch) => emit({ submit: { ...state.submit, ...patch } })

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
      if (state.asked !== (run.phase === 'running')) emit({ asked: run.phase === 'running' })
    },
    run() {
      // Why the input first: without it useLld does nothing, and `asked` would never clear
      if (busy() || !engine().inputNow()) return
      emit({ last: 'run', asked: true, presses: state.presses + 1, submit: state.submit.phase === 'done' ? state.submit : { ...state.submit, phase: 'idle', failure: null } })
      engine().doRun()
    },
    // `save` flushes the files and the drawing
    async submit(slug, save) {
      // Why read once: the page swaps the source only before the first screen, and a missing one means Submit is off
      const send = backend.submitLld
      if (busy() || !send) return
      const mine = ++current
      const fail = (message) => submitted({ phase: 'failed', failure: { message } })
      emit({ last: 'submit', presses: state.presses + 1, submit: { ...state.submit, phase: 'running', failure: null } })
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
      const run = () => (mine === current ? engine().call({ t: 'run', canvas: input.canvas, files: input.files }) : Promise.reject(Object.assign(new Error(), { kind: 'stopped' })))
      let answer
      try {
        answer = await send(slug, submitBody(input, engine().drawing()), { run })
      } catch (error) {
        // a worker's failure carries a kind, the server's refusal a status
        if (mine === current) fail(endNote(error?.kind, 'Submit') ?? submitErrorText(error))
        return
      }
      // Why even when stopped meanwhile: the Submit is stored, so the list and the marks must show it
      emit({ submits: state.submits + 1 })
      onSubmitted()
      if (mine !== current) return
      submitted({ phase: 'done', outcome: { result: answer.result, sent: sentOf(input), saved: answer.saved !== false } })
    },
    stop() {
      if (state.submit.phase === 'running') {
        current++
        submitted({ phase: 'stopped', failure: null })
        engine().stop()
      } else if (state.asked) engine().stop()
    },
  }
}
