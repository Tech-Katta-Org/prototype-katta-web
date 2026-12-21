// useHld: everything the problem page needs to run the new HLD judge: the judge's input made from the canvas, Run in the browser, Submit to the server, the reader's
// newest Submit (for "Go for LLD"), and the Serves lists. It is one hook so the page adds one line for it and a page with the switch off mounts none of it
// (`on` false: no state beyond empty values, no request, no judge download). The rules themselves are pure and tested elsewhere (design.js, view.js, submitText.js).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../../api.js'
import { CODE_BLOCKS, defaultServes, toDesign } from './design.js'
import { loadHldRunner } from './load.js'
import { readServes, writeServes } from './servesStore.js'
import { submitErrorText } from './submitText.js'
import { lldNote } from './view.js'

// `doc` is the canvas document, `spec` the problem's description (describe.js, with each endpoint's calledById), `signedIn` and `userId` the reader.
export const useHld = ({ on, slug, spec, doc, catalog, signedIn, userId }) => {
  const [servesMap, setServesMap] = useState(() => (on ? readServes(window.localStorage, slug, userId) : {}))
  const [run, setRun] = useState({ phase: 'idle' })
  const [submit, setSubmit] = useState({ phase: 'idle' })
  const [latest, setLatest] = useState({ state: 'idle' })
  const [note, setNote] = useState('')
  // Why refs: the handlers are called from a button and a shortcut after awaits, when a render's own copies would be stale
  const servesRef = useRef(servesMap)
  servesRef.current = servesMap
  const seq = useRef(0)
  const busy = useRef(false)
  const epoch = useRef(0)
  const gen = useRef(0)

  // The problem's endpoints as the design needs them. Once per problem, not per render.
  const endpoints = useMemo(() => (spec ? spec.endpoints.map((e) => ({ key: e.key, title: e.title, calledById: e.calledById || [] })) : []), [spec])

  // The Serves lists the arrows give, then the judge's input. Why the document's three arrays and not the document: a camera move changes the document but not these
  // arrays (doc.js keeps their identity), and it must not rebuild the input or clear a result.
  const starting = useMemo(() => (on ? defaultServes(doc, catalog, endpoints) : null), [on, doc.nodes, doc.edges, catalog, endpoints]) // eslint-disable-line react-hooks/exhaustive-deps
  const design = useMemo(() => (on ? toDesign(doc, catalog, { serves: servesMap, endpoints, starting }) : null), [on, doc.nodes, doc.groups, doc.edges, catalog, servesMap, endpoints, starting]) // eslint-disable-line react-hooks/exhaustive-deps
  const designRef = useRef(design)
  designRef.current = design
  const docRef = useRef(doc)
  docRef.current = doc

  // Another problem or account has its own lists, its own Submit and its own newest result; a late answer of the old one must not land in the new.
  const first = useRef(true)
  useEffect(() => {
    gen.current += 1
    busy.current = false
    setSubmit({ phase: 'idle' })
    if (first.current) {
      first.current = false
      return
    }
    setServesMap(on ? readServes(window.localStorage, slug, userId) : {})
  }, [on, slug, userId])

  // An edit makes a Run's picture and the note about it wrong, so both go (the old page does the same for its overlay).
  useEffect(() => {
    seq.current += 1
    setRun((r) => (r.phase === 'idle' ? r : { phase: 'idle' }))
    setNote('')
  }, [design])

  // The reader's newest Submit, read once per problem and account: it says whether HLD is done (Go for LLD) and fills the Result tab after a reload.
  // Why `epoch`: a Submit that finishes while this read is out is newer than the read, so the read must not overwrite it.
  const loadLatest = useCallback(() => {
    const mine = ++epoch.current
    const my = gen.current
    setLatest({ state: 'loading' })
    api.getHldLatest(slug).then(
      (r) => mine === epoch.current && my === gen.current && setLatest({ state: 'ready', hldDone: r.hldDone === true, submission: r.submission || null, result: r.result || null }),
      () => mine === epoch.current && my === gen.current && setLatest({ state: 'error' }),
    )
  }, [slug])
  useEffect(() => {
    if (!on || !signedIn) {
      epoch.current += 1
      setLatest({ state: 'idle' })
      return
    }
    loadLatest()
  }, [on, signedIn, userId, loadLatest])

  // Run for HLD: the visible tests, in this browser, nothing saved, no sign-in. The judge chunk is fetched here, on the first press (load.js).
  const doRun = useCallback(async () => {
    const my = ++seq.current
    setRun({ phase: 'running' })
    try {
      const { runHld, files } = await loadHldRunner(slug)
      const result = await runHld({ ...files, design: designRef.current })
      if (my === seq.current) setRun({ phase: 'done', result })
    } catch (err) {
      if (my === seq.current) setRun({ phase: 'error', error: err })
    }
  }, [slug])

  // Submit for HLD: the drawing goes in the request, the server judges every test and stores the banded result. One at a time here too (the server also refuses a second).
  const doSubmit = useCallback(async () => {
    if (busy.current) return
    busy.current = true
    const my = gen.current
    const sent = designRef.current
    setSubmit({ phase: 'waiting' })
    try {
      const res = await api.postHldSubmission(slug, sent)
      if (my !== gen.current) return
      epoch.current += 1
      const hldDone = res.hldDone === true
      setSubmit({ phase: 'done', sent, result: res.result, submission: res.submission, hldDone })
      setLatest({ state: 'ready', hldDone, submission: res.submission || null, result: res.result })
    } catch (err) {
      if (my === gen.current) setSubmit({ phase: 'error', message: submitErrorText(err) })
    } finally {
      if (my === gen.current) busy.current = false
    }
  }, [slug])

  // Go for LLD (D2): never opens anything yet; what it says is view.js lldNote. A failed read of the newest Submit is tried again on the tap, so a short outage does
  // not leave the button saying the wrong thing.
  const goLld = useCallback(() => {
    setNote(lldNote(latest))
    if (latest.state === 'error') loadLatest()
  }, [latest, loadLatest])

  // The card's Serves tab. Why `filled`: a part with no list of its own shows the starting one and says so. A change is kept in this browser (servesStore.js).
  const serves = useMemo(() => {
    if (!on) return null
    return {
      endpoints: endpoints.map((e) => ({ key: e.key, title: e.title })),
      applies: (component) => catalog.byId.has(component) && CODE_BLOCKS.includes(catalog.blockOf(component)),
      valueOf: (id) => (Object.hasOwn(servesMap, id) ? servesMap[id] : (starting && starting.get(id)) || []),
      filled: (id) => !Object.hasOwn(servesMap, id),
      onChange: (id, list) => {
        const next = { ...servesRef.current, [id]: list }
        servesRef.current = next
        setServesMap(next)
        writeServes(window.localStorage, slug, userId, next, new Set(docRef.current.nodes.map((n) => n.id)))
      },
    }
  }, [on, endpoints, catalog, servesMap, starting, slug, userId])

  return { design, run, doRun, submit, doSubmit, submitting: submit.phase === 'waiting', latest, done: latest.state === 'ready' && latest.hldDone, note, goLld, serves }
}
