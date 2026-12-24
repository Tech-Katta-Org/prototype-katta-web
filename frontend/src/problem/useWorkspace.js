// useWorkspace: one problem's canvas, answer and files, kept in React state, in localStorage and (signed in) on the server.
// It is the glue between the pure rules (autosave.js, canvas/doc.js) and the page; it holds no rules of its own except
// the order of things on load.
import { useCallback, useEffect, useRef, useState } from 'react'
import * as api from '../api.js'
import { onBeforeSignOut } from '../auth.jsx'
import { createSaver, loadRetryDelay, planLoad } from '../autosave.js'
import { releaseGuard } from '../release.js'
import { emptyDoc, fingerprint, normalise, saveableBytes, toSaveable, LIMITS } from '../canvas/doc.js'
import { emptyFiles, filesFingerprint, forSave, checkFiles, normaliseFiles } from './files.js'
import { applyCanvasEdit } from './canvasEdit.js'
import { adoptSnapshot } from './solution.js'
import { clearLocal, markSaved, mergeDrafts, readLocal, remainingDraft, usableRecord, writeLocal } from './local.js'

// slug -> the flush of the page just left (see cleanup); a page for the same slug waits for it before reading storage
const pendingFlush = new Map()
// an automatic reload (release.js) must also wait for the save of a page already left, and hear if it failed
releaseGuard.onBeforeReload(async () => {
  const left = await Promise.all(pendingFlush.values())
  return { unsaved: left.some((r) => r.unsaved) }
})

export const useWorkspace = ({ slug, user, catalog }) => {
  const userId = user ? user.id : null
  const [phase, setPhase] = useState('loading')
  const [canvas, setCanvasState] = useState(emptyDoc)
  const [answer, setAnswerState] = useState('')
  const [files, setFilesState] = useState(emptyFiles)
  const [status, setStatus] = useState({ state: 'saved', message: '' })
  const [conflict, setConflict] = useState(null)
  // everything the callbacks need lives in one mutable object per (slug, user), so a late answer from an earlier page
  // can never write into a newer one (each effect run makes a new `ctx` and the old one is disposed)
  const ctxRef = useRef(null)

  useEffect(() => {
    const ctx = {
      slug,
      userId,
      saver: null, // created only after the server's copy has been read (see loadServer)
      canvas: emptyDoc(),
      answer: '',
      files: emptyFiles(),
      // a half counts as a local copy only when this device changed it and the server has not confirmed it yet
      edited: { canvas: false, answer: false, files: false },
      versions: { canvas: 0, answer: 0, files: 0 },
      bases: { canvas: '', answer: '', files: '' },
      fromSolution: false,
      retry: null,
      attempts: 0,
      dead: false,
      // true once this ctx's own load has finished (the server's copy is in, or the device's copy is all there is); applyCanvasEdit's `whenLoaded` reads it
      loaded: false,
    }
    ctxRef.current = ctx
    setPhase('loading')
    setConflict(null)

    // A flush started when the same problem was left a moment ago may still be out. Its answer carries the newest version, and the
    // stored record is rewritten when it lands, so this page reads storage and loads the server only after it has settled; reading
    // earlier would start from the old version and later write it back over the newer one (a 409 on the next save).
    const begin = () => {
      // ---- what is on this device ----
      // Signed out, a record stamped with an account is not shown or uploaded; signed in, only this account's records and drafts
      // made while signed out are used. This device may be shared.
      // Signed out: only the draft made signed out. Signed in: this account's record, with any half of the signed-out draft that was
      // edited laid over it (that is the sign-out -> sign-in flow; its halves have no server versions yet, so they are reconciled
      // against the server like any unsynced edit).
      const anon = readLocal(slug, true)
      const account = userId ? usableRecord(readLocal(slug), userId) : null
      const merged = mergeDrafts(account, anon, Boolean(userId))
      ctx.canvas = merged.canvas ? normalise(merged.canvas) : emptyDoc()
      ctx.answer = merged.answer
      ctx.files = merged.files ? normaliseFiles(merged.files) : emptyFiles()
      ctx.edited = merged.edited
      ctx.versions = merged.versions
      ctx.bases = merged.bases
      // Why here: only the sign-in that takes the signed-out draft takes the design kept beside it
      if (userId && (merged.took.canvas || merged.took.files)) adoptSnapshot(slug, userId)
      // the honest mark is the account's own: a signed-out draft never has it (the solution needs sign-in) and it is not laid over by one
      // Why still carried with no reader: earlier visits stored it (the old Copy to Canvas), and a save must not drop it
      ctx.fromSolution = Boolean(account && account.fromSolution)

      const serializers = { canvas: (doc) => fingerprint(doc, catalog), answer: (t) => t, files: filesFingerprint }
      ctx.serializers = serializers

      // every edit and every confirmed save lands here first (localStorage before the server, API-DESIGN 3.3)
      const persist = () => {
        // an account's copy goes under the account's key and a signed-out draft under the :anon key, never over each other
        return writeLocal(slug, {
          user: userId,
          canvas: toSaveable(ctx.canvas, catalog),
          answer: ctx.answer,
          files: ctx.files,
          edited: ctx.edited,
          canvasVersion: ctx.versions.canvas,
          answerVersion: ctx.versions.answer,
          filesVersion: ctx.versions.files,
          canvasBase: ctx.bases.canvas,
          answerBase: ctx.bases.answer,
          filesBase: ctx.bases.files,
          fromSolution: ctx.fromSolution,
        }, !userId)
      }
      ctx.persist = persist
      // pushes a copy into both the mutable record and React, used when the server's copy replaces ours
      const adopt = (name, value) => {
        if (name === 'canvas') {
          ctx.canvas = value
          setCanvasState(value)
        } else if (name === 'files') {
          ctx.files = value
          setFilesState(value)
        } else {
          ctx.answer = value
          setAnswerState(value)
        }
      }
      ctx.adopt = adopt

      setCanvasState(ctx.canvas)
      setAnswerState(ctx.answer)
      setFilesState(ctx.files)

      if (!userId) {
        // Signed out: localStorage only, no requests; signing in later brings the draft through the same load rules.
        setStatus({ state: 'local', message: '' })
        ctx.loaded = true
        setPhase('ready')
        return
      }

      // ---- the saver: built only once the server's versions are known ----
      const makeSaver = () =>
        createSaver({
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
            files: {
              serialize: serializers.files,
              send: async (doc, version, opts) => {
                // only notes of parts still on the canvas go up (JUDGE.md 9.1), and a copy over the limits is explained here
                // in the server's words instead of becoming a 413 that retries nothing
                const toSend = forSave(doc, ctx.canvas)
                const tooBig = checkFiles(toSend)
                if (tooBig) throw new api.ApiError(413, tooBig)
                const res = await api.putFiles(slug, toSend, version, opts)
                return { value: normaliseFiles(res.files.doc), version: res.files.version }
              },
              body: (doc, version) => JSON.stringify({ files: forSave(doc, ctx.canvas), version }),
            },
          },
          onStatus: (s) => !ctx.dead && setStatus(s),
          onSaved: (name, value, version, replaced, savedSerialized, sentSerialized) => {
            if (ctx.dead) {
              // A save that finished after the page was left (it was flushed on the way out). Its version must still reach the stored
              // record, or the next visit would find the server ahead of this device and ask a false conflict. The stored content is
              // compared with what was SENT (the server may have rewritten it, so the saved text can differ from it); when they match
              // the record takes the server's copy as the live page does, and when they do not a remounted page has moved on and
              // the record is left alone.
              const rec = readLocal(slug)
              const current = rec ? (name === 'canvas' ? (rec.canvas ? serializers.canvas(normalise(rec.canvas)) : '') : name === 'files' ? filesFingerprint(rec.files) : rec.answer) : null
              const stored = name === 'canvas' ? toSaveable(value, catalog) : value
              const next = markSaved(rec, userId, name, { version, sent: sentSerialized, saved: savedSerialized, value: stored }, current)
              if (next) writeLocal(slug, next)
              return
            }
            ctx.versions[name] = version
            ctx.bases[name] = savedSerialized
            // nothing typed since this save: the server now holds everything this device has for the half
            if (serializers[name](value) === savedSerialized) ctx.edited[name] = false
            if (replaced) adopt(name, value)
            persist()
          },
          onConflict: (name, err) => {
            if (ctx.dead) return
            // the 409 carries the server's current copy of both halves (null if it was deleted); only the half that
            // conflicted is recorded, so the choice never touches the other one
            const ws = err.body && err.body.workspace
            // updatedAt is when that copy was saved, shown in the question so the person can tell which is newer (spec 9)
            const entry =
              name === 'canvas'
                ? { value: ws && ws.canvas.doc ? normalise(ws.canvas.doc) : emptyDoc(), version: ws ? ws.canvas.version : 0, updatedAt: ws ? ws.canvas.updatedAt : null }
                : name === 'files'
                  ? { value: ws && ws.files && ws.files.doc ? normaliseFiles(ws.files.doc) : emptyFiles(), version: ws && ws.files ? ws.files.version : 0, updatedAt: ws && ws.files ? ws.files.updatedAt : null }
                  : { value: ws ? ws.answer.text : '', version: ws ? ws.answer.version : 0, updatedAt: ws ? ws.answer.updatedAt : null }
            setConflict((c) => ({ ...(c || {}), [name]: entry }))
          },
          // the api module has already told the header; the page re-initialises as signed out
          onUnauthorized: () => {},
        })

      // ---- load the server's copy and apply the load rules (planLoad) ----
      const loadServer = async () => {
        ctx.retry = null
        let workspace
        try {
          ;({ workspace } = await api.getWorkspace(slug))
        } catch (err) {
          if (ctx.dead) return
          // Could not read the server's copy, so its versions are unknown: NO saver exists and nothing is sent (a save with
          // version 0 would be a conflict at best and an overwrite at worst). Work continues on this device; ask again with backoff.
          setStatus({ state: 'offline', message: '' })
          ctx.loaded = true
          setPhase('ready')
          if (!err || err.status !== 401) {
            ctx.retry = setTimeout(loadServer, loadRetryDelay(ctx.attempts))
            ctx.attempts += 1
          }
          return
        }
        if (ctx.dead) return
        ctx.attempts = 0

        const server = {
          canvas: {
            value: workspace && workspace.canvas.doc ? normalise(workspace.canvas.doc) : emptyDoc(),
            version: workspace ? workspace.canvas.version : 0,
            empty: !(workspace && workspace.canvas.doc),
          },
          answer: {
            value: workspace ? workspace.answer.text : '',
            version: workspace ? workspace.answer.version : 0,
            empty: !workspace || workspace.answer.text === '',
            updatedAt: workspace ? workspace.answer.updatedAt : null,
          },
          // a row saved before the files half existed has none; it reads as an untouched half, never as an error
          files: {
            value: workspace && workspace.files && workspace.files.doc ? normaliseFiles(workspace.files.doc) : emptyFiles(),
            version: workspace && workspace.files ? workspace.files.version : 0,
            empty: !(workspace && workspace.files && workspace.files.doc),
            updatedAt: workspace && workspace.files ? workspace.files.updatedAt : null,
          },
        }
        server.canvas.updatedAt = workspace ? workspace.canvas.updatedAt : null
        const plan = planLoad({
          local: { value: { canvas: ctx.canvas, answer: ctx.answer, files: ctx.files }, edited: ctx.edited, versions: ctx.versions, bases: ctx.bases },
          server,
          serializers,
        })
        ctx.saver = makeSaver()
        const pending = {}
        for (const name of Object.keys(serializers)) {
          const p = plan[name]
          ctx.versions[name] = p.version
          ctx.bases[name] = p.base
          ctx.edited[name] = p.edited
          if (p.action === 'use-server') adopt(name, p.init.value)
          ctx.saver.init(name, p.init)
          if (p.hold) {
            ctx.saver.holdForConflict(name)
            pending[name] = { ...p.conflict, updatedAt: server[name].updatedAt }
          }
        }
        persist()
        // The signed-out draft now lives in this account's record, except a half skipped because the account had its own unsynced edit:
        // that half stays in the :anon record (taken halves marked not edited, so they are not laid over the account again) and is
        // merged on a later load once the account's half is synced. Nothing left means the key goes.
        const left = remainingDraft(anon, merged.took)
        if (left) writeLocal(slug, left, true)
        else clearLocal(slug, true)
        setCanvasState(ctx.canvas)
        setAnswerState(ctx.answer)
        setFilesState(ctx.files)
        if (Object.keys(pending).length > 0) setConflict(pending)
        ctx.loaded = true
        setPhase('ready')
      }
      ctx.loadServer = loadServer
      void loadServer()
    }
    const earlier = pendingFlush.get(slug)
    if (earlier) {
      // settles either way (a failed flush must not leave the page loading forever)
      // and a flush that hangs must not either: after 4 s the page starts anyway (a late save still lands through markSaved)
      let started = false
      const go = () => {
        clearTimeout(ctx.waitTimer)
        if (started || ctx.dead) return
        started = true
        begin()
      }
      ctx.waitTimer = setTimeout(go, 4000)
      void earlier.then(go, go)
    } else {
      begin()
    }

    // ---- leaving the page ----
    // pagehide covers closing and navigating away; visibilitychange covers mobile browsers that never fire pagehide.
    // The saver sends at most one request however many of these fire.
    const leave = () => ctx.saver && ctx.saver.leave()
    const onHidden = () => document.visibilityState === 'hidden' && leave()
    // back online: retry the load now if it failed, else save what was waiting, without making the person edit again
    const onOnline = () => {
      if (ctx.saver) void ctx.saver.flush()
      else if (ctx.retry !== null && ctx.loadServer) {
        clearTimeout(ctx.retry)
        void ctx.loadServer()
      }
    }
    window.addEventListener('pagehide', leave)
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('online', onOnline)
    // signing out ends the session, so what is waiting must be saved first
    const offBeforeSignOut = onBeforeSignOut(() =>
      // without a saver (the first load failed) nothing could have been sent, so any edit made here is unsaved
      ctx.saver ? ctx.saver.flush() : { unsaved: ctx.edited.canvas || ctx.edited.answer || ctx.edited.files },
    )

    // before an automatic reload: signed in, the server must have everything; signed out, this device's copy must really be written
    // (nothing edited, nothing to lose)
    const offBeforeReload = releaseGuard.onBeforeReload(() => {
      if (ctx.saver) return ctx.saver.flush()
      const edited = ctx.edited.canvas || ctx.edited.answer || ctx.edited.files
      return { unsaved: edited && (Boolean(userId) || !ctx.persist?.()) }
    })

    return () => {
      offBeforeReload()
      window.removeEventListener('pagehide', leave)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('online', onOnline)
      offBeforeSignOut()
      clearTimeout(ctx.retry)
      clearTimeout(ctx.waitTimer)
      // Moving to another page inside the app: save what is waiting now (the page is alive, so no keepalive is needed). The saver
      // is disposed only after the flush settles: disposing at once would make flush send nothing and drop the answer of a save
      // that is already out, leaving a stale version in the stored record.
      ctx.dead = true
      if (ctx.saver) {
        const saver = ctx.saver
        const done = saver.flush().finally(() => {
          saver.dispose()
          if (pendingFlush.get(slug) === done) pendingFlush.delete(slug)
        })
        pendingFlush.set(slug, done)
      }
    }
  }, [slug, userId, catalog])

  // ---- edits ----
  // `quiet` is for a camera move the app made on its own (the auto-pan that clears the part card); applyCanvasEdit says why it is not an edit
  const setCanvas = useCallback((updater, opts) => {
    const next = applyCanvasEdit(ctxRef.current, updater, opts)
    if (next) setCanvasState(next)
  }, [])

  const setAnswer = useCallback((text) => {
    const ctx = ctxRef.current
    if (!ctx || ctx.dead || !ctx.persist || text === ctx.answer) return
    ctx.answer = text
    ctx.edited.answer = true
    setAnswerState(text)
    ctx.persist()
    if (ctx.saver) ctx.saver.edit('answer', text)
  }, [])

  // the files half: one document of every file and every part's description, saved as a whole with its own version
  const setFiles = useCallback((updater) => {
    const ctx = ctxRef.current
    if (!ctx || ctx.dead || !ctx.persist) return
    const next = typeof updater === 'function' ? updater(ctx.files) : updater
    if (next === ctx.files) return
    ctx.files = next
    ctx.edited.files = true
    setFilesState(next)
    ctx.persist()
    if (ctx.saver) ctx.saver.edit('files', next)
  }, [])

  // ---- the person's choice after a conflict: it applies only to the halves that are in conflict ----
  const resolveConflict = useCallback(
    (choice) => {
      const ctx = ctxRef.current
      const pending = conflict
      if (!ctx || !pending || !ctx.saver) return
      setConflict(null)
      for (const [name, server] of Object.entries(pending)) {
        if (choice === 'mine') {
          // resend this device's copy on top of the server's current version
          void ctx.saver.keepMine(name, server.version)
        } else {
          ctx.adopt(name, server.value)
          ctx.versions[name] = server.version
          ctx.bases[name] = ctx.serializers[name](server.value)
          ctx.edited[name] = false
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
    // refused until the page has begun (it may still be waiting for the previous page's flush): there is nothing loaded to clear,
    // and clearing storage now would race that flush's late write. The button is also disabled outside the 'ready' phase.
    if (!ctx || !ctx.persist) return false
    // Saves that are out must finish first and nothing new may start: a save landing after the DELETE would recreate the row, and
    // the next save of the fresh start would meet a version conflict it did not cause.
    if (ctx.saver) await ctx.saver.quiesce()
    if (ctx.userId) {
      try {
        await api.deleteWorkspace(ctx.slug)
      } catch (err) {
        if (ctx.saver) ctx.saver.resume()
        setStatus({ state: 'error', message: (err && err.error) || 'Could not start over' })
        return false
      }
    }
    clearLocal(ctx.slug, !ctx.userId)
    ctx.edited = { canvas: false, answer: false, files: false }
    ctx.versions = { canvas: 0, answer: 0, files: 0 }
    ctx.bases = { canvas: '', answer: '', files: '' }
    // starting over from the starting design is the one thing that clears the honest mark
    ctx.fromSolution = false
    const blank = emptyDoc()
    ctx.canvas = blank
    ctx.answer = ''
    ctx.files = emptyFiles()
    setCanvasState(blank)
    setAnswerState('')
    setFilesState(ctx.files)
    setConflict(null)
    if (ctx.saver) ctx.saver.reset({ canvas: { value: blank, version: 0 }, answer: { value: '', version: 0 }, files: { value: ctx.files, version: 0 } })
    return true
  }, [])

  // Ctrl/Cmd + S (FRONTEND.md 4.2): send what is waiting now instead of after the 2 s pause; signed out there is no server, so it only reports the local copy
  const saveNow = useCallback(() => {
    const ctx = ctxRef.current
    return ctx && ctx.saver ? ctx.saver.flush() : Promise.resolve()
  }, [])

  return { phase, canvas, answer, files, setCanvas, setAnswer, setFiles, status, conflict, resolveConflict, startOver, saveNow, signedIn: Boolean(userId) }
}
