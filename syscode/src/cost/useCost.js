// Why this hook: it turns the drawing on screen into the meter's state, asking the worker only when what is priced has changed
import { useEffect, useMemo, useState } from 'react'
import { toDesign } from '@renovate/judge2/hld/design.js'
import { catalog } from '../canvas/catalog.js'
import { spawnJudge } from '../judge/run.js'
import { createPricer } from './pricer.js'

// long enough that a row of presses on a size is one question, short enough to feel at once
export const PRICE_AFTER_MS = 300

// Why as text: it has no positions and no labels, so a camera move or a dragged part gives the same text and nothing is priced again.
// '' means there is nothing to price (only callers), and null that the drawing could not be read at all, which must not break it
export function priceKey(doc, endpoints) {
  try {
    const design = toDesign(doc, catalog, { endpoints })
    return design.parts.some((part) => part.kind !== 'client') ? JSON.stringify(design) : ''
  } catch {
    return null
  }
}

// Why pure: every state of the line is tested without React. An answer of the same cloud stays while the next one is worked out, so the line does not blink;
// one of another cloud never does, because it would be shown under the wrong name
export function costState({ key, cloud, answer, failed }) {
  if (key === '') return { kind: 'empty' }
  if (key === null || failed) return { kind: 'error' }
  return answer?.cloud === cloud ? answer.cost : { kind: 'loading' }
}

// `hidden` while LLD has the drawing's place: nothing is fetched or priced for a line nobody sees
export function useCost({ slug, doc, endpoints, cloud, hidden }) {
  // Why from the three lists: a camera move makes a new document with the same lists
  const key = useMemo(() => priceKey(doc, endpoints), [doc.nodes, doc.edges, doc.groups, endpoints])
  const [pricer] = useState(() => createPricer({ spawn: spawnJudge }))
  const [idle, setIdle] = useState(false)
  const [answer, setAnswer] = useState(null)
  // Why the cloud that failed and not a flag: choosing another cloud must show loading, not the last one's failure
  const [failed, setFailed] = useState(null)

  // Why after the page is idle: the judge is large, and the drawing must be on screen and usable first
  useEffect(() => {
    const wait = globalThis.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500))
    const handle = wait(() => setIdle(true))
    return () => (globalThis.cancelIdleCallback ?? clearTimeout)(handle)
  }, [])
  // Why on leaving: the next problem has a drawing, and a meter, of its own
  useEffect(() => () => pricer.stop(), [pricer])

  useEffect(() => {
    if (!idle || hidden || !key) return
    // an answer that arrives after the next edit is dropped
    let live = true
    // Why no wait for a first price or another cloud: only edits come in streams
    const timer = setTimeout(
      () => {
        pricer.ask({ slug, design: JSON.parse(key), cloud }).then(
          (cost) => {
            if (!live) return
            setAnswer({ cloud, cost })
            setFailed(null)
          },
          () => {
            if (!live) return
            setAnswer(null)
            setFailed(cloud)
          },
        )
      },
      answer?.cloud === cloud ? PRICE_AFTER_MS : 0,
    )
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [idle, hidden, key, cloud, slug, pricer])

  return costState({ key, cloud, answer, failed: failed === cloud })
}
