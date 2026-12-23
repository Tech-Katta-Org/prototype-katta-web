// CanvasTab: the Canvas tab's layout and the small amount of state around the editor (notices, the add-group form). The selection is owned by the page,
// because the run results now live in the console panel and a click on an issue there must select a part here.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as ops from '../canvas/doc.js'
import * as connectTool from '../canvas/connect.js'
import * as assist from '../canvas/assist.js'
import { useLazyWorld } from '../world/useLazyWorld.js'
import { Icon } from '../shell/icons.jsx'
import { Canvas3D } from './Canvas3D.jsx'
import { CanvasEditor } from './CanvasEditor.jsx'
import { ViewToggle } from './ViewToggle.jsx'
import { KeyboardParts } from './KeyboardParts.jsx'
import { useLink } from './ConnectHandles.jsx'
import { PartCard } from './PartCard.jsx'
import { partNames } from './names.js'
import { useTool } from './useTool.js'
import { Settings } from './Settings.jsx'
import { Sidebar } from './Sidebar.jsx'
import { usePhone } from './usePhone.js'

// the add-group form is plain controlled inputs; its values only become a group when the person presses Add
const AddGroup = ({ onAdd }) => {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ kind: 'region', label: '', w: 20, d: 12 })
  if (!open) return <button className="btn" onClick={() => setOpen(true)}>Add group</button>
  return (
    <span className="add-group">
      <select aria-label="Group kind" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
        {ops.GROUP_KINDS.map((k) => <option key={k}>{k}</option>)}
      </select>
      <input aria-label="Group label" placeholder="Label" maxLength={ops.LIMITS.nodeLabel} value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} />
      <input aria-label="Group width" type="number" min="1" max={ops.LIMITS.coord} value={form.w} onChange={(e) => setForm({ ...form, w: e.target.value })} />
      ×
      <input aria-label="Group depth" type="number" min="1" max={ops.LIMITS.coord} value={form.d} onChange={(e) => setForm({ ...form, d: e.target.value })} />
      <button className="btn primary" onClick={() => { onAdd({ kind: form.kind, label: form.label, size: [Number(form.w) || 20, Number(form.d) || 12] }); setOpen(false) }}>Add</button>
      <button className="btn ghost" onClick={() => setOpen(false)}>Cancel</button>
    </span>
  )
}

// Where the open card sits on the stage, in stage pixels, or null when no card is open. The card floats over the drawing, so the views need to know which part of
// it they must keep the selected part out of (canvas/clearance.js). `key` ties the measurement to one selection, so a stale size from the card before is never acted on.
// Why a ResizeObserver: on a phone the sheet's height follows its tab (a long Code tab is taller than Description), and a rotation resizes the stage.
const useCardRect = (stageRef, selKey, open, phone) => {
  const [rect, setRect] = useState(null)
  useLayoutEffect(() => {
    const stage = stageRef.current
    const card = open && stage ? stage.querySelector(':scope > .settings') : null
    if (!card) {
      setRect(null)
      return undefined
    }
    const measure = () => {
      const s = stage.getBoundingClientRect()
      const c = card.getBoundingClientRect()
      const next = { key: selKey, x: Math.round(c.left - s.left), y: Math.round(c.top - s.top), w: Math.round(c.width), h: Math.round(c.height), stageW: Math.round(s.width), stageH: Math.round(s.height) }
      // an unchanged rectangle keeps the old object, so nothing downstream re-runs for a measurement that found nothing new
      setRect((prev) => (prev && Object.keys(next).every((k) => prev[k] === next[k]) ? prev : next))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(card)
    ro.observe(stage)
    return () => ro.disconnect()
  }, [stageRef, selKey, open, phone])
  return rect
}

// `fileApi` is what the part card needs: the files half (its notes) and the problem's callers and caps: { files, setFiles, judge, serves }
// `roles` (client id -> title, kit.js roleTitles) names role-set Clients in both views (K1)
// `wire` is the reader's "Connect new parts for me" (D2, D3): on, a new part goes in the middle of the arrow it lands on, or is wired to its neighbour
// `partPrices` (new HLD judge only, H9b) is a Map of part id to "Name: $X / month" from the cost meter; the part under the pointer, or the one the keyboard is on, shows its line.
// `focus` ({ id, n }) is a part link pressed in a result: once the part's card is measured, the views pan to that part; `n` tells two presses of one link apart
export const CanvasTab = ({ doc, onChange, catalog, run, selection, onSelect: setSelection, history, fileApi, roles = null, seedFit = 0, wire = true, highlight = null, partPrices = null, focus = null }) => {
  // the 3D world is made once with the tab and lives as long as it: it starts at once (the reader came to draw) and the 2D editor shows only when 3D is off or cannot run (FRONTEND.md 5.3)
  const hostRef = useRef(null)
  // the problem's judge file, whose caps limit the copy and replica buttons (null before it loads or for a free canvas: then nothing is capped)
  const judge = fileApi ? fileApi.judge || null : null
  // the names the results use ("App server 1"), worked out once per change of the parts and handed to both views and the card
  const names = useMemo(() => partNames(doc, catalog, roles), [doc.nodes, catalog, roles]) // eslint-disable-line react-hooks/exhaustive-deps
  // Why the HLD judge's own cap and count: it limits the parts drawn (callers are given, not drawn); without one, the canvas's own limit of everything
  const partsCap = judge?.sizeCaps?.parts ?? null
  const drawn = partsCap === null ? doc.nodes.length : doc.nodes.filter((n) => catalog.blockOf(n.component) !== 'client').length
  const { world, view } = useLazyWorld(hostRef, { start: 'now', label: 'Your design in 3D', still: true, arrows: true })
  const flat = view.status === 'flat'
  const [tool, setTool] = useTool(focus)
  // The Traffic view (FRONTEND.md 5.5) needs the load figures of the last Run's scale step, and they go when an edit clears the run, so the button is only live while they are there.
  // The choice itself is kept, so Traffic comes back by itself after the next Run that has figures.
  const [trafficChoice, setTrafficChoice] = useState(false)
  const canTraffic = run.phase === 'done' && !!(run.overlay && run.overlay.traffic)
  const traffic = trafficChoice && canTraffic
  // A fit request: `n` counts requests (the views fit when it changes), `quiet` says it was the page's own (the starting design was laid), so the new camera
  // is not saved as an edit. Why one state: the count and its kind must reach the views in the same render.
  // `ifOutside`: the id of a part just added, so the views fit only when that part is out of sight (null for a fit the reader or the page asked for outright)
  const [fit, setFit] = useState({ n: 0, quiet: false, ifOutside: null })
  const fitToken = fit.n
  // WHY: the page lays the starting design after this tab mounted, on a canvas the views had already framed empty; fitting again shows every caller.
  // WHY the count seen at mount is skipped: a tab opened after the kit was laid frames it by itself, and fitting again on every return to the tab would undo
  // the reader's own pan and zoom
  const seenSeed = useRef(seedFit)
  useEffect(() => {
    if (seedFit === seenSeed.current) return
    seenSeed.current = seedFit
    setFit((f) => ({ n: f.n + 1, quiet: true, ifOutside: null }))
  }, [seedFit])
  const conn = useRef(connectTool.idle())
  const [notice, setNotice] = useState(null)
  // The connect handles' shared state (hover, a clicked handle waiting for a part) and the one way an arrow is made from them; both views get it, so the 2D and 3D handles behave the same
  const link = useLink({ onChange, onSelect: setSelection, onNotice: setNotice })
  // whether the last press was a finger: the handles are 44 px instead of 24 and show on the selected part only (a finger has no hover)
  const [touch, setTouch] = useState(false)
  // The part the keyboard is on (FRONTEND.md 8). It is drawn as selected but is not the selection, so Tab through the parts never opens a card on every stop.
  const [kbPart, setKbPart] = useState(null)
  const stageRef = useRef(null)
  // phone layout (FRONTEND.md 4.1): the parts list is a bottom sheet behind a "Parts" button, and the part card is a bottom sheet too
  const phone = usePhone()
  const [partsOpen, setPartsOpen] = useState(false)
  // Why: a sheet left open when the window grows past the phone width would come back, still "open", the next time it shrinks
  useEffect(() => {
    if (!phone) setPartsOpen(false)
  }, [phone])
  const shown = kbPart ? { type: 'node', id: kbPart } : selection
  // The hovered part's price (H9b). Why the keyboard's part first: Tab through the parts is the keyboard's hover. Why not on touch: a finger has no hover, and the meter's
  // own breakdown above the canvas lists every part's price for it.
  const priceId = kbPart || (touch ? null : link.hover)
  const priceText = partPrices && priceId ? partPrices.get(priceId) : null
  // Enter on a part: select it for real (which opens its card) and move focus into the card, so the keyboard continues where the card is
  const openFromKeyboard = (id) => {
    setSelection({ type: 'node', id })
    setNotice(null)
    window.setTimeout(() => {
      const first = stageRef.current && stageRef.current.querySelector('[data-testid="part-card"] input, [data-testid="part-card"] button')
      if (first) first.focus()
    }, 0)
  }

  // Delete and Backspace remove the selection, except while typing in a field (Backspace edits text there)
  const removeSelection = useCallback(() => {
    if (!selection) return
    onChange((d) => {
      if (selection.type === 'node') return ops.removeNode(d, selection.id).doc
      if (selection.type === 'group') return ops.removeGroup(d, selection.id).doc
      return ops.removeEdge(d, selection.from, selection.to).doc
    })
    setSelection(null)
  }, [selection, onChange])
  // Delete and Backspace remove the selection, but only when the key was pressed inside the canvas area (a window listener also
  // fired while the Answer tab was showing and focus sat on a button) and never while typing in a field, where Backspace edits text
  const onKeyDown = (e) => {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return
    const t = e.target
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return
    if (!selection) return
    e.preventDefault()
    removeSelection()
  }
  // In full size, Esc must first close the panel or deselect. Why on the window, before the others: the focus is often outside the canvas (on the full size
  // button), and marking the key handled is what tells useLayout to stay in full size. Why only while the canvas shows: a hidden selection must not eat Esc
  useEffect(() => {
    if (!selection) return undefined
    const onKey = (e) => {
      const stage = stageRef.current
      if (e.key !== 'Escape' || e.isComposing || !stage?.offsetParent) return
      // Why only from the canvas, the bare page or the full size button: Esc in a search box, a menu or a dialog closes that, and the selection must stay
      if (e.target !== document.body && !stage.contains(e.target) && !e.target.closest?.('.panel-full')) return
      e.preventDefault()
      setSelection(null)
      // Why: the panel that may have held the focus is gone, and Delete must still reach the canvas
      stage.focus({ preventScroll: true })
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [selection, setSelection])
  // The area takes focus when the canvas is pressed so the keys above reach it; a press on a field inside it (the settings
  // panel) keeps its own focus
  const onStagePointerDown = (e) => {
    setTouch(e.pointerType === 'touch')
    if (!/^(INPUT|SELECT|TEXTAREA|BUTTON|OPTION)$/.test(e.target.tagName)) e.currentTarget.focus({ preventScroll: true })
  }

  const addGroup = (spec) => {
    let created = null
    let error = null
    onChange((d) => {
      // a new group starts at the origin and is then dragged where it belongs
      const r = ops.addGroup(d, { ...spec, pos: [0, 0] })
      created = r.id
      error = r.error || null
      return r.doc
    })
    setNotice(error)
    if (created) setSelection({ type: 'group', id: created })
  }

  // The note after an assisted edit (D2, D3, D5): { text, after, arrows } where `after` is the document the edit made and `arrows` the arrows D3 drew on its own
  // (null for an insert or a pattern, whose Undo is the whole step). Why `after`: the note speaks of that edit only, so it goes as soon as the design changes again.
  const [assistNote, setAssistNote] = useState(null)
  useEffect(() => {
    if (assistNote && (doc.nodes !== assistNote.after.nodes || doc.edges !== assistNote.after.edges)) setAssistNote(null)
  }, [doc.nodes, doc.edges, assistNote])
  // Shows the note for one assisted edit's result (r from canvas/assist.js), and selects the part it made
  const afterAssist = useCallback(
    (r, auto) => {
      if (!r) return
      setNotice(r.error || null)
      if (r.id) setSelection({ type: 'node', id: r.id })
      setAssistNote(r.note && !r.error ? { text: r.note, after: r.doc, arrows: auto ? r.drawn : null } : null)
    },
    [setSelection],
  )
  // The note's Undo. Why two kinds: after D3 the reader asked for the part and not the arrows, so Undo takes back the arrows only (as its own edit); after an
  // insert or a pattern every change was the one gesture, so Undo is the ordinary undo of that step.
  const undoAssist = () => {
    const n = assistNote
    setAssistNote(null)
    if (!n) return
    if (n.arrows) onChange((d) => n.arrows.reduce((acc, [f, t]) => ops.removeEdge(acc, f, t).doc, d))
    else history.undo()
  }

  // Every way a part is added (a drop in either view, the sidebar's +) goes through here, so all of them insert and wire the same way (D2, D3). Without a drop
  // point the part goes on the selected arrow if it fits there, else to the free spot nearest where the camera looks.
  // WHY inside onChange's updater: it reads the newest document, so two quick presses never pick the same spot from a stale copy.
  const addPart = useCallback(
    (component, { pos = null, edge = null } = {}) => {
      let r = null
      onChange((d) => {
        const t = d.view && Array.isArray(d.view.target) ? [d.view.target[0], d.view.target[2]] : [0, 0]
        r = assist.addPart(d, catalog, component, { pos, edge, wire, around: t, roles })
        return r.doc
      })
      afterAssist(r, !!(r && r.auto))
      // a part that landed out of sight brings the view to it (the views check where it is; one in sight leaves the reader's pan and zoom alone)
      if (r && r.id && !r.error) setFit((f) => ({ n: f.n + 1, quiet: false, ifOutside: r.id }))
    },
    [onChange, catalog, wire, roles, afterAssist],
  )
  const addFromList = useCallback(
    (component) => addPart(component, { edge: selection && selection.type === 'edge' ? { from: selection.from, to: selection.to } : null }),
    [addPart, selection],
  )
  // D5: one of the card's pattern buttons on the current selection
  const runPattern = useCallback(
    (pattern) => {
      if (!selection) return
      let r = null
      onChange((d) => {
        r = assist.applyPattern(d, catalog, selection, pattern, roles, judge)
        return r.doc
      })
      afterAssist(r, false)
    },
    [onChange, catalog, selection, roles, afterAssist, judge],
  )
  const patterns = useMemo(() => assist.patternsFor(doc, catalog, selection, judge), [doc, catalog, selection, judge])

  // The Connect tool (both views): the first press picks the part an arrow starts at, the second finishes it. The part that is waiting is shown as selected.
  const pressPart = useCallback(
    (id) => {
      const r = connectTool.press(conn.current, id)
      conn.current = r.state
      if (r.connect) {
        let error = null
        onChange((d) => {
          const out = ops.connect(d, r.connect[0], r.connect[1])
          error = out.error || null
          return out.doc
        })
        setNotice(error)
        setSelection(error ? null : { type: 'edge', from: r.connect[0], to: r.connect[1] })
      } else if (r.state.from) {
        setNotice(null)
        setSelection({ type: 'node', id })
      } else setSelection(null)
    },
    [onChange, setSelection],
  )
  // ---- keep the selected part out from under the card ----
  const cardOpen = !!selection && tool !== 'connect'
  const selKey = selection ? `${selection.type}:${selection.id || selection.from}` : ''
  const cardRect = useCardRect(stageRef, selKey, cardOpen, phone)
  // Why a counter: the views pan when it changes (like fitToken), so "pan now" is an event and not a state they would redo on every render.
  const [clearToken, setClearToken] = useState(0)
  // Why the pan waits for the pointer to be released: a press on a part both selects it (opening the card) and starts a drag, and a view that moved mid-drag would
  // slide the part out from under the finger.
  const pressed = useRef(false)
  const waiting = useRef(false)
  useEffect(() => {
    const down = () => { pressed.current = true }
    const up = () => {
      pressed.current = false
      if (waiting.current) {
        waiting.current = false
        setClearToken((n) => n + 1)
      }
    }
    window.addEventListener('pointerdown', down, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    return () => {
      window.removeEventListener('pointerdown', down, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
    }
  }, [])
  // Why only a part and only for the card measured for this very selection: a group or an arrow has no handle to protect, and an old measurement may be the previous card's size
  const clear = selection && selection.type === 'node' && cardRect && cardRect.key === selKey ? cardRect : null
  useEffect(() => {
    if (!clear) return
    if (pressed.current) waiting.current = true
    else setClearToken((n) => n + 1)
  }, [clear])
  // the card as measured for this selection, whatever is selected: fits and pans keep clear of it
  const cover = cardOpen && cardRect && cardRect.key === selKey ? cardRect : null
  // Why wait for the card's measure: a link pressed in a maximised result brings the canvas back first, and only then has it a size
  const [panTo, setPanTo] = useState(0)
  const panned = useRef(null)
  useEffect(() => {
    if (!focus || panned.current === focus || !clear || !clear.stageW || selection.id !== focus.id) return
    panned.current = focus
    setPanTo((n) => n + 1)
  }, [focus, clear, selection])
  const chooseTool = (t) => {
    conn.current = connectTool.idle()
    setTool(t)
  }

  return (
    <div className="canvas-tab">
      {phone && partsOpen && <div className="backdrop sheet-backdrop" onClick={() => setPartsOpen(false)} aria-hidden="true" />}
      <Sidebar
        catalog={catalog}
        thumbs3d={view.status === 'on'}
        // Why the sheet closes on add: the person came to put a part on the drawing, and the sheet would cover the part they just added
        onAdd={(id) => { addFromList(id); setPartsOpen(false) }}
        sheet={phone}
        open={partsOpen}
        onClose={() => setPartsOpen(false)}
      />
      <div className="canvas-main">
        <div className="canvas-toolbar">
          {phone && (
            <button type="button" className="btn sm" aria-haspopup="dialog" aria-expanded={partsOpen} aria-controls="parts-sheet" onClick={() => setPartsOpen(true)}>
              Parts
            </button>
          )}
          <ViewToggle world={world} view={view} />
          <button type="button" className={`btn sm ${tool === 'connect' ? 'primary' : ''}`} aria-pressed={tool === 'connect'} onClick={() => chooseTool(tool === 'connect' ? 'select' : 'connect')} title="Connect: press a part, then the part it calls">
            <Icon name="connect" size={14} />
            Connect
          </button>
          {/* shown only when a Run has load figures to draw: a judge that gives none never offers a button that cannot work */}
          {canTraffic && (
            <button type="button" className={`btn sm ${traffic ? 'primary' : ''}`} aria-pressed={traffic} onClick={() => setTrafficChoice((v) => !v)} title="Traffic: requests moving along the arrows, parts coloured by load">
              Traffic
            </button>
          )}
          <AddGroup onAdd={addGroup} />
          <span className="grow" />
          <button type="button" className="icon-btn sm" onClick={history.undo} disabled={!history.canUndo} aria-label="Undo" title="Undo (Ctrl/Cmd + Z)"><Icon name="undo" size={16} /></button>
          <button type="button" className="icon-btn sm" onClick={history.redo} disabled={!history.canRedo} aria-label="Redo" title="Redo (Ctrl/Cmd + Shift + Z)"><Icon name="redo" size={16} /></button>
          <button type="button" className="icon-btn sm" onClick={() => setFit((f) => ({ n: f.n + 1, quiet: false, ifOutside: null }))} aria-label="Fit to screen" title="Fit to screen"><Icon name="fit" size={16} /></button>
        </div>
        {/* the counts and the hint on their own thin line, so the buttons above keep one row at any width */}
        <div className="canvas-meta muted small">
          <span><span className={partsCap !== null && drawn > partsCap ? 'error' : undefined} data-testid="part-count">{drawn}/{partsCap ?? ops.LIMITS.nodes} parts</span> · {doc.edges.length}/{ops.LIMITS.edges} arrows · {doc.groups.length}/{ops.LIMITS.groups} groups</span>
          {notice && <span className="error small" role="alert">{notice}</span>}
          {/* what the Connect tool is waiting for: the button alone did not say what to press */}
          {tool === 'connect' && (
            <span className="connect-how small" role="status" data-testid="connect-how">
              {conn.current.from ? `Now press the part that ${names.get(conn.current.from) || 'this part'} calls (press it again to cancel).` : 'Press the part that calls, then the part it calls.'}
            </span>
          )}
          {/* what an assisted add or pattern did (D2, D3, D5), with its Undo, so nothing is drawn behind the reader's back */}
          {assistNote && (
            <span className="assist-note small" role="status" data-testid="assist-note">
              {assistNote.text}
              <button type="button" className="btn ghost sm" onClick={undoAssist} title={assistNote.arrows ? 'Remove the arrows drawn for you (the part stays)' : 'Undo this change'}>Undo</button>
            </span>
          )}
          {tool !== 'connect' && <span className="hint">{flat ? 'Drag a component in · drag from a dot on a part to connect · Delete removes' : 'Drag a component in · drag from a dot on a part to connect · right-drag to orbit · Delete removes'}</span>}
        </div>
        {/* the settings float over the drawing only (not the run results below it), so a long issue is never covered */}
        <div className="canvas-stage" tabIndex={0} onKeyDown={onKeyDown} onPointerDown={onStagePointerDown} onDrop={(e) => e.currentTarget.focus({ preventScroll: true })} aria-label="Canvas" ref={stageRef}>
          <KeyboardParts names={names} doc={doc} catalog={catalog} highlight={kbPart} onHighlight={setKbPart} onChange={onChange} onEnter={openFromKeyboard} onNotice={setNotice} />
          {/* the 3D host is always mounted (the world owns the canvas inside it) and is only hidden while the flat view is showing */}
          <div className="canvas3d" ref={hostRef} hidden={flat} data-testid="canvas3d" />
          {world && <Canvas3D world={world} hostRef={hostRef} highlight={highlight} ready={view.status === 'on'} doc={doc} roles={roles} onAddPart={addPart} wire={wire} onChange={onChange} catalog={catalog} selection={shown} onSelect={(s) => { setSelection(s); setNotice(null) }} run={run} onNotice={setNotice} tool={tool} onPressPart={pressPart} fitToken={fitToken} fitQuiet={fit.quiet} fitIfOutside={fit.ifOutside} traffic={traffic} clear={clear} clearToken={clearToken} link={link} touch={touch} names={names} cover={cover} panTo={panTo} />}
          {!flat && view.status !== 'on' && <p className="canvas-loading muted small" role="status">Loading 3D…</p>}
          {/* the hovered part's monthly price from the cost meter (H9b): a quiet chip in the bottom-left corner, clear of the keyboard's part button at the top-left */}
          {priceText && <p className="canvas-part-price small" role="status" data-testid="canvas-part-price">{priceText} <span className="hld-meter-label">estimate</span></p>}
          {flat && <CanvasEditor doc={doc} highlight={highlight} roles={roles} onAddPart={addPart} wire={wire} onChange={onChange} catalog={catalog} selection={shown} onSelect={(s) => { setSelection(s); setNotice(null) }} run={run.phase === 'done' ? run.overlay : null} onNotice={setNotice} tool={tool} onPressPart={pressPart} fitToken={fitToken} fitQuiet={fit.quiet} fitIfOutside={fit.ifOutside} traffic={traffic} clear={clear} clearToken={clearToken} link={link} touch={touch} names={names} cover={cover} panTo={panTo} />}
          {/* a part opens its card (Description, Settings, Code), an arrow or a group the plain settings. They stay closed while the Connect tool is on: its waiting part is shown selected, and the panel would cover the parts on the right that the second press needs */}
          {selection && tool !== 'connect' && (selection.type === 'node'
            ? <PartCard key={selection.id} name={names.get(selection.id)} doc={doc} nodeId={selection.id} catalog={catalog} onChange={onChange} onNotice={setNotice} onRemove={removeSelection} onClose={() => setSelection(null)} patterns={patterns} onPattern={runPattern} {...fileApi} />
            : <Settings doc={doc} selection={selection} catalog={catalog} roles={roles} onChange={onChange} onRemove={removeSelection} onNotice={setNotice} onClose={() => setSelection(null)} patterns={patterns} onPattern={runPattern} />)}
        </div>
      </div>
    </div>
  )
}
