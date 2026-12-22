// useHld: everything the problem page needs to run the new HLD judge: the judge's input made from the canvas, Run in the browser, Submit to the server, the reader's
// newest Submit (for "Go for LLD"), and the Serves lists. It is one hook so the page adds one line for it. `on` is false until the problem's description has
// loaded: no design is made and the canvas is not touched before then. The rules themselves are pure and tested elsewhere (design.js, view.js, submitText.js).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../../api.js'
import { setNodeServes } from '../../canvas/doc.js'
import { isKit } from '../../problem/kit.js'
import { migrateCallers } from './callerMove.js'
import { CODE_BLOCKS, defaultServes, toDesign } from './design.js'
import { loadHldRunner } from './load.js'
import { clearServes, migrateServes, readServes, servesKey } from './servesStore.js'
import { submitErrorText } from './submitText.js'
import { lldNote } from './view.js'

// `doc` is the canvas document, `spec` the problem's description (describe.js, with each endpoint's calledById), `signedIn` and `userId` the reader. `onEdit` is the page's
// own way to change the canvas (its undo history and autosave sit behind it). `onMove` is the page's way to make the one-time move of older lists: it changes the canvas and
// saves it like an edit but leaves no undo step, and it does nothing until the workspace of this problem and account has finished loading; `{ quiet }` (canvasEdit.js) leaves it
// unsaved. `ready` is true once the workspace has opened; it only says when to look again, as `onMove` itself decides whether the move may happen. `kit` is the problem's
// starting canvas (kit.js).
export const useHld = ({ on, ready, slug, spec, doc, catalog, kit, signedIn, userId, onEdit, onMove }) => {
  const [run, setRun] = useState({ phase: 'idle' })
  const [submit, setSubmit] = useState({ phase: 'idle' })
  const [latest, setLatest] = useState({ state: 'idle' })
  const [note, setNote] = useState('')
  // Why a ref: the Serves tab's handler must call the page's newest `edit`, not the one of the render that made the card
  const onEditRef = useRef(onEdit)
  onEditRef.current = onEdit
  // Why a ref too: the move's effect should not run again just because the page made a new function
  const onMoveRef = useRef(onMove)
  onMoveRef.current = onMove
  // Why refs: the handlers are called from a button and a shortcut after awaits, when a render's own copies would be stale
  const seq = useRef(0)
  const busy = useRef(false)
  const epoch = useRef(0)
  const gen = useRef(0)

  // The problem's endpoints as the design needs them. Once per problem, not per render.
  const endpoints = useMemo(() => (spec ? spec.endpoints.map((e) => ({ key: e.key, title: e.title, calledById: e.calledById || [] })) : []), [spec])

  // The Serves lists the arrows give, then the judge's input. Why the document's three arrays and not the document: a camera move changes the document but not these
  // arrays (doc.js keeps their identity), and it must not rebuild the input or clear a result.
  const starting = useMemo(() => (on ? defaultServes(doc, catalog, endpoints) : null), [on, doc.nodes, doc.edges, catalog, endpoints]) // eslint-disable-line react-hooks/exhaustive-deps
  // (a Serves list is on its node, so a change of it changes `doc.nodes` and rebuilds the input like any other edit)
  const design = useMemo(() => (on ? toDesign(doc, catalog, { endpoints, starting }) : null), [on, doc.nodes, doc.groups, doc.edges, catalog, endpoints, starting]) // eslint-disable-line react-hooks/exhaustive-deps
  const designRef = useRef(design)
  designRef.current = design
  // the canvas the design was made from: a result keeps it, as the names of its parts are the ones they had when they were sent
  const docRef = useRef(doc)
  docRef.current = doc
  // The judged content as one string, once per change: a result is out of date only when this differs from what was sent (moving or renaming a part does not,
  // and undoing back to the sent design makes it current again)
  const designKey = useMemo(() => JSON.stringify(design), [design])

  // Another problem or account has its own Submit and its own newest result; a late answer of the old one must not land in the new.
  useEffect(() => {
    gen.current += 1
    busy.current = false
    setSubmit({ phase: 'idle' })
  }, [slug, userId])

  // A Run belongs to its problem: moving to another drops it, and an answer still on its way
  useEffect(() => {
    seq.current += 1
    setRun({ phase: 'idle' })
  }, [slug])

  // The one-time move of the lists an earlier visit kept in this browser (servesStore.js): put on their parts as one change of the canvas, then forgotten. Why `onMove` and not
  // `onEdit`: the move is not something the reader did, so it must not be an undo step (Ctrl+Z would take the lists off the canvas, and the browser's copy is gone by then); it is
  // still saved with the drawing. Why `ready`: it is when to look again after a load; the page's `onMove` itself refuses until the workspace of this very problem and account has
  // loaded (in the render where either changes `ready` still belongs to the old one, and the move would land on the local canvas before the server's and clear the browser's copy).
  // Why cleared only when the change really ran: the updater is then never called, and the lists must survive until a visit when it is. Why `moved`: the move is made once per
  // account and problem, so a list the reader later unticks on the canvas is never brought back.
  const moved = useRef('')
  useEffect(() => {
    if (!on || !ready) return
    const key = servesKey(slug, userId)
    if (moved.current === key) return
    const map = readServes(window.localStorage, slug, userId)
    if (Object.keys(map).length) {
      let ran = false
      onMoveRef.current((d) => {
        ran = true
        return migrateServes(d, catalog, map)
      })
      if (!ran) return
    }
    moved.current = key
    clearServes(window.localStorage, slug, userId)
  }, [on, ready, slug, userId, catalog])

  // The rename of the caller ids an older drawing holds (callerMove.js), through `onMove` for the same reasons as the lists above. Why not once, like them: it keeps no copy
  // that could bring back something the reader removed, and an old id can arrive again after the first look (an undo of an edit made before this problem's description had
  // loaded, the server's copy read after an offline start, "use the server's copy" on a conflict). Why `quiet` for the untouched starting kit: opening a problem is not
  // working on it, so it must not be saved (the server would tick it attempted); the new ids are saved with the first real edit, and renamed again next visit until then.
  // Why a function: it is asked about the very document the rename was made on, not this render's copy.
  const callerIds = useMemo(() => (spec ? spec.callers.map((c) => c.id) : []), [spec])
  useEffect(() => {
    if (!on || !ready || migrateCallers(doc, slug, callerIds) === doc) return
    onMoveRef.current((d) => migrateCallers(d, slug, callerIds), { quiet: (next) => isKit(next, kit) })
  }, [on, ready, slug, userId, doc.nodes, callerIds, kit]) // eslint-disable-line react-hooks/exhaustive-deps

  // An edit makes the Go for LLD note old, so it goes. A Run's result stays (the reader edits while reading it) and says the design changed (`runStale`).
  useEffect(() => {
    setNote('')
  }, [design])

  // The reader's newest Submit, read once per problem and account: it says whether HLD is done (Go for LLD) and fills the Result tab after a reload.
  // Why `epoch`: a Submit that finishes while this read is out is newer than the read, so the read must not overwrite it.
  // Why not waiting for `on`: the read needs no description, so the Submissions tab and the done mark still work when the description fails to load.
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
    if (!signedIn) {
      epoch.current += 1
      setLatest({ state: 'idle' })
      return
    }
    loadLatest()
  }, [signedIn, userId, loadLatest])

  // Run for HLD: the visible tests, in this browser, nothing saved, no sign-in. The judge chunk is fetched here, on the first press (load.js).
  const doRun = useCallback(async () => {
    const my = ++seq.current
    setRun({ phase: 'running' })
    try {
      const { runHld, files } = await loadHldRunner(slug)
      const sent = designRef.current
      const sentDoc = docRef.current
      const result = await runHld({ ...files, design: sent })
      if (my === seq.current) setRun({ phase: 'done', sent: JSON.stringify(sent), doc: sentDoc, result })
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
    const sentDoc = docRef.current
    setSubmit({ phase: 'waiting' })
    try {
      const res = await api.postHldSubmission(slug, sent)
      if (my !== gen.current) return
      epoch.current += 1
      const hldDone = res.hldDone === true
      setSubmit({ phase: 'done', sent: JSON.stringify(sent), doc: sentDoc, result: res.result, submission: res.submission, hldDone })
      setLatest({ state: 'ready', hldDone, submission: res.submission || null, result: res.result, doc: sentDoc })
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

  // The card's Serves tab. Why `filled`: a part with no list of its own shows the starting one and says so. A change is an edit of the canvas (`node.serves`, doc.js), so it
  // is saved and synced with the drawing and can be undone. Why the node found by id here: the card asks by id, and the list lives on the node.
  const serves = useMemo(() => {
    if (!on) return null
    const own = (id) => doc.nodes.find((n) => n.id === id)?.serves
    return {
      endpoints: endpoints.map((e) => ({ key: e.key, title: e.title })),
      applies: (component) => catalog.byId.has(component) && CODE_BLOCKS.includes(catalog.blockOf(component)),
      valueOf: (id) => (Array.isArray(own(id)) ? own(id) : (starting && starting.get(id)) || []),
      filled: (id) => !Array.isArray(own(id)),
      onChange: (id, list) => onEditRef.current((d) => setNodeServes(d, id, list).doc),
    }
  }, [on, endpoints, catalog, doc.nodes, starting])

  // A stored Submit read from the server carries no names (the server keeps none), so the canvas as it stood when the result was first there names its parts.
  // Why keyed on the result and `ready` only: a later edit must not rename them.
  const latestDoc = useMemo(() => latest.doc ?? doc, [latest.result, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  const runStale = run.phase === 'done' && run.sent !== designKey
  const submitStale = submit.phase === 'done' && submit.sent !== designKey

  return { design, runStale, submitStale, run, doRun, submit, doSubmit, submitting: submit.phase === 'waiting', latest, latestDoc, done: latest.state === 'ready' && latest.hldDone, note, goLld, serves }
}
