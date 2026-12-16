// useWorkspace: one problem's canvas and answer, kept in React state, in localStorage and (signed in) on the server.
// It is the glue between the pure rules (autosave.js, canvas/doc.js) and the page; it holds no rules of its own except
// the order of things on load.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { createSaver, reconcileHalf } from '../autosave.js'
import { emptyDoc, fingerprint, normalise, saveableBytes, toSaveable, LIMITS } from '../canvas/doc.js'
import { clearLocal, readLocal, writeLocal } from './local.js'

// how long to wait before asking the server again after a failed load (the work stays on this device meanwhile)
const LOAD_RETRY_MS = 15000

export const useWorkspace = ({ slug, user, catalog }) => {
  const userId = user ? user.id : null
  const [phase, setPhase] = useState('loading')
  const [canvas, setCanvasState] = useState(emptyDoc)
  const [answer, setAnswerState] = useState('')
  const [status, setStatus] = useState({ state: 'saved', message: '' })
  const [conflict, setConflict] = useState(null)
  // everything the callbacks need lives in one mutable object per (slug, user), so a late answer from an earlier page
  // can never write into a newer one (each effect run makes a new `ctx` and the old one is disposed)
  const ctxRef = useRef(null)

  useEffect(() => {
    const ctx = {
      slug,
      userId,
      saver: null,
      canvas: emptyDoc(),
      answer: '',
      hasLocal: { canvas: false, answer: false },
      versions: { canvas: 0, answer: 0 },
      bases: { canvas: '', answer: '' },
      retry: null,
      dead: false,
    }
    ctxRef.current = ctx
    setPhase('loading')
    setConflict(null)

    // ---- what is on this device ----
    // A record written by a different signed-in account is not this person's draft, so it is ignored (never uploaded to them).
    let rec = readLocal(slug)
    if (rec && rec.user && userId && rec.user !== userId) rec = null
    if (rec) {
      ctx.canvas = rec.canvas ? normalise(rec.canvas) : emptyDoc()
      ctx.answer = rec.answer ?? ''
      ctx.hasLocal = { canvas: rec.canvas !== null, answer: rec.answer !== null }
      // versions and bases only mean something against the same signed-in account
      if (userId && rec.user === userId) {
        ctx.versions = { canvas: rec.canvasVersion, answer: rec.answerVersion }
        ctx.bases = { canvas: rec.canvasBase, answer: rec.answerBase }
      }
    }

    const serializers = { canvas: (doc) => fingerprint(doc, catalog), answer: (t) => t }

    // every edit and every confirmed save lands here first (localStorage before the server, API-DESIGN 3.3)
    const persist = () => {
      writeLocal(slug, {
        user: userId,
        canvas: toSaveable(ctx.canvas, catalog),
        answer: ctx.answer,
        canvasVersion: ctx.versions.canvas,
        answerVersion: ctx.versions.answer,
        canvasBase: ctx.bases.canvas,
        answerBase: ctx.bases.answer,
      })
    }
    ctx.persist = persist
    // pushes a copy into both the mutable record and React, used when the server's copy replaces ours
    const adopt = (name, value) => {
      if (name === 'canvas') {
        ctx.canvas = value
        setCanvasState(value)
      } else {
        ctx.answer = value
        setAnswerState(value)
      }
    }
    ctx.adopt = adopt

    if (!userId) {
      // Signed out: localStorage only, no requests; signing in later brings the draft through the same load rules.
      setStatus({ state: 'local', message: '' })
      setCanvasState(ctx.canvas)
      setAnswerState(ctx.answer)
      setPhase('ready')
      return () => {
        ctx.dead = true
      }
    }

    // ---- the saver: one per page, owns the timers and versions ----
    ctx.saver = createSaver({
      halves: {
        canvas: {
          serialize: serializers.canvas,
          send: async (doc, version, opts) => {
            const saveable = toSaveable(doc, catalog)
            // refused here with the server's own wording instead of sending a request that would be a 413
            if (saveableBytes(saveable) > LIMITS.bytes) throw new api.ApiError(413, 'This canvas is too large to save (63 KB limit). Remove some parts.')
            const res = await api.putCanvas(slug, saveable, version, opts)
            return { value: normalise(res.canvas.doc), version: res.canvas.version }
          },
          body: (doc, version) => JSON.stringify({ canvas: toSaveable(doc, catalog), version }),
        },
        answer: {
          serialize: serializers.answer,
          send: async (text, version, opts) => {
            const res = await api.putAnswer(slug, text, version, opts)
            return { value: res.answer.text, version: res.answer.version }
          },
          body: (text, version) => JSON.stringify({ answer: text, version }),
        },
      },
      onStatus: (s) => !ctx.dead && setStatus(s),
      onSaved: (name, value, version, replaced, savedSerialized) => {
        if (ctx.dead) return
        ctx.versions[name] = version
        ctx.bases[name] = savedSerialized
        if (replaced) adopt(name, value)
        persist()
      },
      onConflict: (name, err) => {
        if (ctx.dead) return
        // the 409 carries the server's current copy of both halves (null if it was deleted)
        const ws = err.body && err.body.workspace
        const entry =
          name === 'canvas'
            ? { value: ws && ws.canvas.doc ? normalise(ws.canvas.doc) : emptyDoc(), version: ws ? ws.canvas.version : 0 }
            : { value: ws ? ws.answer.text : '', version: ws ? ws.answer.version : 0 }
        setConflict((c) => ({ ...(c || {}), [name]: entry }))
      },
      // the api module has already told the header; the page re-initialises as signed out
      onUnauthorized: () => {},
    })

    // ---- load the server's copy and apply the load rules (reconcileHalf) ----
    const loadServer = async () => {
      let workspace
      try {
        ;({ workspace } = await api.getWorkspace(slug))
      } catch (err) {
        if (ctx.dead) return
        // Could not reach the server: work on the local copy and ask again later. Nothing is lost, it is all in localStorage.
        setCanvasState(ctx.canvas)
        setAnswerState(ctx.answer)
        setStatus({ state: 'offline', message: '' })
        setPhase('ready')
        if (!err || err.status !== 401) ctx.retry = setTimeout(loadServer, LOAD_RETRY_MS)
        return
      }
      if (ctx.dead) return

      const server = {
        canvas: {
          value: workspace && workspace.canvas.doc ? normalise(workspace.canvas.doc) : null,
          version: workspace ? workspace.canvas.version : 0,
        },
        answer: { value: workspace ? workspace.answer.text : '', version: workspace ? workspace.answer.version : 0 },
      }
      const pending = {}
      for (const name of ['canvas', 'answer']) {
        const ser = serializers[name]
        const local = name === 'canvas' ? ctx.canvas : ctx.answer
        const serverValue = name === 'canvas' ? server.canvas.value ?? emptyDoc() : server.answer.value
        const serverEmpty = name === 'canvas' ? server.canvas.value === null : server.answer.value === ''
        const { action, version } = reconcileHalf({
          hasLocal: ctx.hasLocal[name],
          localFp: ser(local),
          localBase: ctx.bases[name],
          localVersion: ctx.versions[name],
          serverFp: ser(serverValue),
          serverVersion: server[name].version,
          serverEmpty,
        })
        ctx.versions[name] = version
        if (action === 'use-server') {
          adopt(name, serverValue)
          ctx.bases[name] = ser(serverValue)
          ctx.saver.init(name, { value: serverValue, version })
        } else if (action === 'in-sync') {
          ctx.bases[name] = ser(serverValue)
          ctx.saver.init(name, { value: local, version })
        } else {
          // save-local and conflict both start with the server's copy as the baseline, so this device's copy counts as unsaved
          ctx.saver.init(name, { value: local, version, saved: ser(serverValue) })
          if (action === 'conflict') {
            ctx.saver.holdForConflict(name)
            pending[name] = { value: serverValue, version: server[name].version }
          }
        }
      }
      persist()
      setCanvasState(ctx.canvas)
      setAnswerState(ctx.answer)
      if (Object.keys(pending).length > 0) setConflict(pending)
      setPhase('ready')
    }

    setCanvasState(ctx.canvas)
    setAnswerState(ctx.answer)
    void loadServer()

    // ---- leaving the page ----
    // pagehide covers closing and navigating away; visibilitychange covers mobile browsers that never fire pagehide.
    // The saver sends at most one request however many of these fire.
    const leave = () => ctx.saver && ctx.saver.leave()
    const onHidden = () => document.visibilityState === 'hidden' && leave()
    // back online: save what was waiting without making the person edit again
    const onOnline = () => ctx.saver && ctx.saver.flush()
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('online', onOnline)

    return () => {
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('online', onOnline)
      clearTimeout(ctx.retry)
      // moving to another page inside the app: save what is waiting now (the page is alive, so no keepalive is needed)
      if (ctx.saver) {
        void ctx.saver.flush()
        ctx.saver.dispose()
      }
      ctx.dead = true
    }
  }, [slug, userId, catalog])

  // ---- edits ----
  const setCanvas = useCallback((updater) => {
    const ctx = ctxRef.current
    if (!ctx || ctx.dead) return
    const next = typeof updater === 'function' ? updater(ctx.canvas) : updater
    if (next === ctx.canvas) return
    ctx.canvas = next
    ctx.hasLocal.canvas = true
    setCanvasState(next)
    ctx.persist()
    if (ctx.saver) ctx.saver.edit('canvas', next)
  }, [])

  const setAnswer = useCallback((text) => {
    const ctx = ctxRef.current
    if (!ctx || ctx.dead || text === ctx.answer) return
    ctx.answer = text
    ctx.hasLocal.answer = true
    setAnswerState(text)
    ctx.persist()
    if (ctx.saver) ctx.saver.edit('answer', text)
  }, [])

  // ---- the person's choice after a conflict: the same choice applies to every half that is in conflict ----
  const resolveConflict = useCallback(
    (choice) => {
      const ctx = ctxRef.current
      const pending = conflict
      if (!ctx || !pending) return
      setConflict(null)
      for (const [name, server] of Object.entries(pending)) {
        if (choice === 'mine') {
          // resend this device's copy on top of the server's current version
          void ctx.saver.keepMine(name, server.version)
        } else {
          ctx.adopt(name, server.value)
          ctx.versions[name] = server.version
          ctx.bases[name] = name === 'canvas' ? fingerprint(server.value, catalog) : server.value
          ctx.saver.useServer(name, { value: server.value, version: server.version })
        }
      }
      ctx.persist()
    },
    [conflict, catalog],
  )

  // "Start over": the caller confirms; this clears the server's row (signed in) and this device's copy
  const startOver = useCallback(async () => {
    const ctx = ctxRef.current
    if (!ctx) return
    if (ctx.saver) {
      try {
        await api.deleteWorkspace(ctx.slug)
      } catch (err) {
        setStatus({ state: 'error', message: (err && err.error) || 'Could not start over' })
        return
      }
    }
    clearLocal(ctx.slug)
    ctx.hasLocal = { canvas: false, answer: false }
    ctx.versions = { canvas: 0, answer: 0 }
    ctx.bases = { canvas: '', answer: '' }
    const blank = emptyDoc()
    ctx.canvas = blank
    ctx.answer = ''
    setCanvasState(blank)
    setAnswerState('')
    setConflict(null)
    if (ctx.saver) {
      ctx.saver.init('canvas', { value: blank, version: 0 })
      ctx.saver.init('answer', { value: '', version: 0 })
    }
  }, [])

  return { phase, canvas, answer, setCanvas, setAnswer, status, conflict, resolveConflict, startOver, signedIn: Boolean(userId) }
}
