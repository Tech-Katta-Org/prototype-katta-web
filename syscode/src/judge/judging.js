// Why this store, free of React: what Run, Submit and Stop do is one set of rules, tested in Node with a fake backend and a fake judge
import { failureOf } from './messages.js'

const IDLE = { phase: 'idle', kind: null, outcome: null, failure: null }

// `onSubmitted` refreshes what a Submit changes elsewhere (ticks, streak, calendar)
// `now` is the clock, given by tests
export function createJudging({ backend, runner, onSubmitted, now = Date.now }) {
  const listeners = new Set()
  // Why counted per kind: "Run 2" must be the second press of Run on this visit, so two equal results are told apart
  const tries = { run: 0, submit: 0, check: 0 }
  // `outcome` is the last verdict shown; `verdicts` counts them, so the panel can grow and announce each one
  let state = { ...IDLE, verdicts: 0, submits: 0 }
  // Why a counter: an answer that arrives after Stop, or after the reader left, is dropped
  let current = 0

  const emit = (patch) => {
    state = { ...state, ...patch }
    listeners.forEach((listener) => listener())
  }
  const busy = () => state.phase === 'running'

  // `sent` is the drawing's judged form as text, so an edit later is noticed
  async function go(kind, design, call) {
    if (busy()) return
    const mine = ++current
    const n = ++tries[kind]
    emit({ phase: 'running', kind, failure: null })
    try {
      const answer = await call(mine)
      if (mine !== current) return
      emit({ phase: 'done', outcome: { kind, sent: JSON.stringify(design), stamp: { n, at: now() }, ...answer }, verdicts: state.verdicts + 1 })
    } catch (error) {
      if (mine !== current) return
      emit({ phase: 'failed', failure: failureOf(error) })
    }
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    run: (slug, design) => go('run', design, async () => ({ result: (await runner.run(slug, design, 'run')).result })),
    // LLD's check of a changed drawing. Why a kind of its own: the result is shown like a Submit's, but nothing was recorded
    recheck: (slug, design) => go('check', design, async () => ({ result: (await backend.recheckHld(slug, design)).result })),
    // Why saved first: the drawing that was judged is then the one a reload brings back
    // `drawing` is the canvas as it was at the press, kept with the row so that it can be opened again
    submit: (slug, design, save, drawing) =>
      go('submit', design, async (mine) => {
        await save()
        // stopped while saving: nothing is judged
        if (mine !== current) return null
        const answer = await backend.submitHld(slug, design, { drawing })
        // Why even when stopped meanwhile: the Submit is stored, so the list and the ticks must show it
        emit({ submits: state.submits + 1 })
        onSubmitted()
        return { result: answer.result, submission: answer.submission, saved: answer.saved !== false }
      }),
    stop() {
      if (!busy()) return
      current++
      runner.stop()
      emit({ phase: state.outcome ? 'done' : 'idle', kind: null })
    },
  }
}
