// Why this hook: the top bar, the results and the canvas share one judging session for the problem on screen
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { toDesign } from '@renovate/judge2/hld/design.js'
import * as backend from '../backend/index.js'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { judgeKey } from '../canvas/keys.js'
import { store } from '../progress.js'
import { createJudging } from './judging.js'
import { runner } from './run.js'

const none = () => () => {}

// `problem` is null while loading and `editor` until the canvas is ready. `other` is given while LLD is shown: the keys then call it and not the drawing's judge
export function useJudging(problem, editor, other) {
  const slug = problem?.slug
  // a new problem starts with no result
  const judging = useMemo(() => createJudging({ backend, runner, onSubmitted: () => store.load() }), [slug])
  const state = useSyncExternalStore(judging.subscribe, judging.getState)

  // the words each part has on the canvas
  const titles = (doc) => {
    const describe = describer(doc, { catalog, callers: problem.description.callers, endpoints: problem.description.endpoints })
    return (node) => describe(node).title
  }

  // Why the design as text, once per drawing: the page redraws only when what the judge reads changed, not for every move of a part
  const read = useMemo(() => {
    const seen = new WeakMap()
    const endpoints = problem?.description.endpoints ?? []
    return () => {
      const doc = editor?.getState().doc
      if (!doc) return ''
      if (!seen.has(doc)) {
        const { parts, arrows } = toDesign(doc, catalog, { endpoints })
        const title = titles(doc)
        const nodes = new Map(doc.nodes.map((node) => [node.id, node]))
        // Why names are sent: the judge's sentences then say "API servers" and not "n3"
        seen.set(doc, JSON.stringify({ parts: parts.map((part) => ({ ...part, name: title(nodes.get(part.id)) })), arrows }))
      }
      return seen.get(doc)
    }
  }, [editor, problem])
  const design = useSyncExternalStore(editor?.subscribe ?? none, read)

  // only clients means there is nothing to judge
  const can = useMemo(() => Boolean(design) && JSON.parse(design).parts.some((part) => part.kind !== 'client'), [design])
  const stale = Boolean(state.outcome && editor && design !== state.outcome.sent)
  // marks belong to the drawing that was judged
  useEffect(() => {
    if (stale) editor?.unmark()
  }, [stale, editor])
  // a new verdict starts unmarked; braces, because React would take a returned value for a cleanup
  useEffect(() => {
    editor?.unmark()
  }, [state.verdicts, editor])

  const busy = state.phase === 'running'
  const run = () => can && judging.run(slug, JSON.parse(read()))
  // Why it answers whether the drawing passed: LLD's gate offers a press that checks it and comes straight back to the code
  const submit = async () => {
    if (!can) return false
    await judging.submit(slug, JSON.parse(read()), () => editor.flush(), editor.getState().doc)
    const { phase, outcome } = judging.getState()
    return phase === 'done' && outcome.kind === 'submit' && outcome.result.verdict === 'design_accepted'
  }

  // Why three answers: true passed, false failed (the result is shown), null not judged (busy, stopped or no judge), so nobody is moved for that
  const recheck = async () => {
    if (!can || busy) return null
    const before = judging.getState().verdicts
    await judging.recheck(slug, JSON.parse(read()))
    const { verdicts, outcome } = judging.getState()
    return verdicts === before ? null : outcome.result.verdict === 'design_accepted'
  }

  // Why the worker is stopped on leaving: its answer would belong to another problem
  useEffect(() => () => judging.stop(), [judging])
  // Why when idle and only with a canvas: the judge is fetched before the first press without slowing the first view
  useEffect(() => {
    if (!editor) return
    const idle = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
    const handle = idle(() => runner.preload())
    return () => (globalThis.cancelIdleCallback ?? clearTimeout)(handle)
  }, [editor])
  // Why in the capture phase: the keys work from any focus, before a focused part takes Enter for itself
  useEffect(() => {
    const keys = (event) => {
      const what = judgeKey(event)
      if (!what || document.querySelector('dialog[open]')) return
      event.preventDefault()
      event.stopPropagation()
      const target = other ?? { run, submit }
      what === 'run' ? target.run() : target.submit()
    }
    addEventListener('keydown', keys, true)
    return () => removeEventListener('keydown', keys, true)
  })

  // Why two answers: the bar takes the same shape in both modes, and in LLD Run can be on while Submit is not
  return { ...state, busy, can: { run: can && !busy, submit: can && !busy }, stale, run, submit, recheck: backend.recheckHld && recheck, stop: judging.stop }
}
