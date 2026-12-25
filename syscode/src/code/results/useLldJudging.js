// Why this hook: the problem bar and the results panel share one LLD judging session for the problem on screen
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import { useLldSend } from '@renovate/judge2/lld/useLldSend.js'
import * as backend from '../../backend/index.js'
import { store } from '../../progress.js'
import { createLldJudging } from './judging.js'

// `lld` is useLld's answer, `data` the problem's public LLD data, `files` the workspace's files, `save` flushes files and drawing.
// Why the caller keys its component by slug: the requests being edited and their answers belong to one problem
export function useLldJudging({ slug, lld, data, files, save }) {
  // Why a ref: the store must call the newest functions, not the ones of the render that made it
  const engine = useRef(null)
  engine.current = { doRun: lld.doRun, call: lld.call, stop: lld.stop, inputNow: lld.inputNow, drawing: () => lld.latest.current.design }
  const judging = useMemo(() => createLldJudging({ backend, engine: () => engine.current, onSubmitted: () => store.load() }), [slug])
  const state = useSyncExternalStore(judging.subscribe, judging.getState)
  const send = useLldSend({ endpoints: data.problem.endpoints, call: lld.call, inputNow: lld.inputNow, latest: lld.latest })

  useEffect(() => judging.sync(lld.run), [judging, lld.run])
  // Why left and not stopped on the way out: an answer here would belong to another problem, but a Submit on the server is found again
  useEffect(() => {
    judging.resume(slug)
    return () => judging.leave()
  }, [judging])

  // The judge's caller ids in the problem's own words. Why keyed on the canvas text: names change only when the drawing does
  const names = useMemo(() => {
    const callers = lld.latest.current.design?.parts.filter((p) => p.caller) ?? []
    return new Map(callers.map((p) => [`client_${p.id}`, data.problem.callers.find((c) => c.id === p.caller)?.name ?? 'a client']))
  }, [lld.canvasKey, data])
  const titles = useMemo(() => new Map(data.visible.map((test) => [test.id, test.title])), [data])

  const busy = state.submit.phase === 'running' ? 'submit' : state.asked || lld.run.phase === 'running' ? 'run' : false
  // Why the canvas text: it is empty until every part has its file, and only then can the judge be given the design
  const ready = lld.canvasKey !== ''
  const canRun = ready && !busy
  const run = () => judging.run()
  const submit = () => judging.submit(slug, save, () => ({ files }))
  // Why one Stop for all three: they share the worker, and ending it ends whatever it is doing
  const stop = () => (judging.busy() ? judging.stop() : lld.stop())

  return {
    bar: {
      busy,
      submits: state.submits,
      can: { run: canRun, submit: canRun },
      why: ready ? '' : 'Your files are still being made.',
      run,
      submit,
      stop,
    },
    panel: {
      load: lld.load,
      run: lld.run,
      submit: state.submit,
      runStamp: state.runStamp,
      last: state.last,
      presses: state.presses,
      hiddenTests: backend.HIDDEN_TESTS,
      files,
      canvas: lld.canvasKey,
      names,
      titles,
      send,
      onRun: run,
      onSubmit: submit,
      onStop: stop,
    },
  }
}
