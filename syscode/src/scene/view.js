// Why: one live view of a canvas document; the page hands over the drawing and this keeps the picture true to it
import * as THREE from 'three'
import { makeCamera } from './camera.js'
import { makeDots } from './dots.js'
import { plain } from './describe.js'
import { corners, extent } from './extent.js'
import { makeFloor } from './floor.js'
import { makeKit } from './kit.js'
import { makeLabels } from './labels.js'
import { makeParts } from './parts.js'
import { makePaths } from './paths.js'
import { makePointing } from './pointing.js'
import { makePreview } from './preview.js'
import { quality } from './quality.js'
import { makeStage } from './stage.js'
import { makeZones } from './zones.js'

// how far and how slowly the camera sways, so the picture feels alive without moving anything out of frame
const SWAY = 7
const SWAY_MS = 4000

// `describer(doc)` answers each part's look and words; `scale` turns document units into scene units. Null without WebGL.
// `flow: false` leaves out the moving dots; `crowded` is the zoom below which names are hidden (see labels.js).
// `holdSway` frames a swaying view so nothing is cut at either end of the sway.
export function createScene(host, { spin = false, labels = true, describer = plain, scale = 0.6, nearest, onLost, flow = true, crowded, air, holdSway } = {}) {
  const settings = quality()
  const canvas = document.createElement('canvas')
  const stage = makeStage(canvas, settings)
  if (!stage) return null
  host.appendChild(canvas)
  const { renderer, scene } = stage
  // for a reader who wants less motion, still pictures without dots
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const kit = makeKit()
  const floor = makeFloor(scene)
  scene.fog = new THREE.Fog(0, 30, 90)
  const camera = makeCamera(scene)
  const parts = makeParts(scene, kit)
  const zones = makeZones(scene)
  const paths = makePaths(scene, kit)
  const dots = makeDots(scene, kit)
  const names = labels ? makeLabels(host, crowded) : null
  // Why only when asked: framing both ends of the sway costs a little size, which only a drawing that fills its panel needs
  const turns = holdSway && spin && !still ? [-SWAY, 0, SWAY] : undefined

  let T = null
  let doc = null
  // `selected` is a part's id; a chosen zone or arrow is kept apart from it
  const marks = { selected: null, zone: null, arrow: null, hovered: null, states: {}, load: null, connecting: false }
  let frame = 0
  let last = 0
  let onScreen = false
  let width = 0
  let height = 0
  // until the reader moves the camera, the drawing is framed again whenever the panel changes size
  let moved = false
  // names are only placed again when something they follow changed, not for every dot frame
  let stale = true
  let dirty = true

  // Why: everything on screen is brought up to date here, then drawn once
  function draw(time) {
    if (!width || !height) return
    if (!still && flow) dots.move(paths.all, time)
    camera.place(spin && !still ? SWAY * Math.sin(time / SWAY_MS) : 0)
    renderer.render(scene, camera.camera)
    if (stale) names?.update({ parts: parts.all, paths: paths.all, zones: zones.all, camera: camera.camera, width, height, pxPerUnit: camera.pxPerUnit(height), ...marks })
    stale = Boolean(spin && !still)
    dirty = false
  }

  // Why it stops itself: with nothing moving (no arrows, or less motion) a frame is drawn only when something changed
  const tick = (time) => {
    frame = 0
    const moving = !still && onScreen && ((flow && paths.all.size > 0) || spin)
    // an edit is drawn at once; dots alone run at the quality's rate, with slack so a 60 Hz screen gives 30
    if (dirty || time - last >= settings.frameMs - 4) {
      last = time
      draw(time)
    }
    if (moving) run()
  }
  // Why: nothing runs while the tab is hidden or the view is scrolled away
  function run() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(tick)
  }
  const redraw = () => {
    stale = dirty = true
    run()
  }

  // Why together: the shadow box and the floor follow the drawing's extent
  function surround() {
    const { x, z, span } = extent(corners(parts.all, zones.all))
    stage.shadows(x, z, span)
    floor.cover(x, z, span)
  }
  // Why kept: a panel that changes its size frames the drawing as the last time, clear of the card and the lines over it
  // Why a function: the card may be closed by then, so what covers the drawing is measured again
  let covered = () => [0]
  // framed while hidden, without a size: done when the panel is back
  let owed = false
  function frameAll(measure = covered) {
    covered = measure
    const [right, bands] = measure()
    owed = !(width && height)
    if (!owed) camera.fit(corners(parts.all, zones.all), width, height, { right, ...bands, nearest, air, turns })
    moved = false
    redraw()
  }

  // Why one function: a new drawing and a new look bring the same four sets up to date
  function update() {
    if (parts.sync(doc.nodes, describer(doc), scale)) renderer.shadowMap.needsUpdate = true
    zones.sync(doc.groups, scale)
    paths.sync(doc.edges, parts.all)
    parts.paint(marks)
    paths.paint(marks.arrow)
  }

  // Why no full rebuild: each set updates only what differs, so dragging one of 150 parts stays smooth
  function setDoc(next) {
    const first = !doc
    doc = next
    update()
    surround()
    if (first) frameAll()
    else redraw()
  }
  const mark = (patch) => {
    Object.assign(marks, patch)
    parts.paint(marks)
    paths.paint(marks.arrow)
    redraw()
  }

  const ghost = makePreview({ scene, kit, parts: parts.all, scale })
  // Why a redraw here: nothing else changed that would ask for one
  const preview = (from, to) => {
    ghost(T, from, to)
    redraw()
  }

  // Why read from the host: a section may override the page's colours, as the banner does
  function relook() {
    const css = getComputedStyle(host)
    T = (name) => css.getPropertyValue(`--${name}`).trim()
    stage.light(T)
    floor.paint(T)
    scene.fog.color.set(T('s-floor'))
    dots.material.color.set(T('s-dot'))
    parts.relook(T)
    zones.relook(T)
    paths.relook(T)
    if (doc) {
      update()
      renderer.shadowMap.needsUpdate = true
    }
    redraw()
  }
  relook()

  // Why: the drawing buffer follows the panel; an unchanged size must not clear the picture
  // the size it was last seen with
  let seen = ''
  const sized = new ResizeObserver(() => {
    const w = host.clientWidth
    const h = host.clientHeight
    if (w === width && h === height) return
    width = w
    height = h
    if (!w || !h) return
    // Why: "Code" hides the drawing, and "Design" brought it back framed anew: every part stood elsewhere, and a click hit another one
    if (seen === `${w} ${h}`) return owed ? frameAll() : redraw()
    seen = `${w} ${h}`
    renderer.setSize(w, h, false)
    camera.camera.aspect = w / h
    if (!moved) frameAll()
    else redraw()
    draw(last)
  })
  sized.observe(host)
  const watched = new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting
    redraw()
  })
  watched.observe(host)
  // the mode button changes data-look, and the parts change colour with it
  const looked = new MutationObserver(relook)
  looked.observe(document.documentElement, { attributes: true, attributeFilter: ['data-look'] })
  document.addEventListener('visibilitychange', redraw)
  // the browser may take the context away; the page then falls back
  const lost = () => onLost?.()
  canvas.addEventListener('webglcontextlost', lost)

  // Why: leaving the page must stop the loop and give back all GPU memory
  function dispose() {
    cancelAnimationFrame(frame)
    sized.disconnect()
    watched.disconnect()
    looked.disconnect()
    document.removeEventListener('visibilitychange', redraw)
    // before the forced loss below, which would report it as a failure
    canvas.removeEventListener('webglcontextlost', lost)
    ghost(T)
    parts.clear()
    zones.clear()
    paths.clear()
    names?.dispose()
    floor.dispose()
    dots.dispose()
    kit.dispose()
    stage.dispose()
    canvas.remove()
  }

  const pointing = makePointing({ canvas, camera, parts, scale })
  return {
    setDoc,
    setSelected: (ref) => {
      const id = (kind) => (ref?.kind === kind ? ref.id : null)
      mark({ selected: id('part'), zone: id('zone'), arrow: id('arrow') })
    },
    setHovered: (hovered) => hovered !== marks.hovered && mark({ hovered }),
    // whether Connect waits for a part, when no part has its dot
    setConnecting: (connecting) => mark({ connecting }),
    setStates: (states) => mark({ states: states ?? {} }),
    // how full each part was in a run: Map of id to { state, word }
    setLoad: (load) => mark({ load: load ?? null }),
    ...pointing,
    pickAt: (x, y) => names?.partAt(x, y) ?? pointing.pickAt(x, y),
    preview,
    getCamera: camera.get,
    setCamera: (next) => {
      camera.set(next)
      moved = true
      redraw()
    },
    frame: frameAll,
    // whether any corner of the drawing is under the card (`right`) or outside the panel
    cut(right = 0) {
      if (!width || !height) return false
      const free = right ? (2 * (width - right)) / width - 1 : 1
      return corners(parts.all, zones.all).some((p) => {
        p.project(camera.camera)
        return p.x < -1 || p.x > free || Math.abs(p.y) > 1
      })
    },
    // Why `moved`: the panel resizing afterwards must not pull the camera back to the whole drawing
    showParts(ids, right = 0) {
      const some = new Map(ids.map((id) => [id, parts.all.get(id)]).filter(([, part]) => part))
      if (!some.size || !width || !height) return
      camera.fit(corners(some, new Map()), width, height, { right, nearest })
      moved = true
      redraw()
    },
    relook,
    dispose,
  }
}
