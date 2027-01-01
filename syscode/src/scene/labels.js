// Why HTML over the canvas: names stay sharp in the page's own font and tokens, at any zoom
import * as THREE from 'three'
import { placePills } from './pills.js'
import { LABEL_LIFT } from './pointing.js'
import './scene.css'

// below this many pixels per scene unit names would only cover each other, so only the marked parts keep theirs
const CROWDED_PX = 22
// half the floor an arrow head covers, in scene units (see HEAD_LENGTH in paths.js)
const HEAD = 0.3

// Why `crowdedPx` can be 0: a small read-only drawing must name every part, however far out it is
export function makeLabels(host, crowdedPx = CROWDED_PX) {
  // the parts' names, so that names shown at every zoom can then be put clear of the parts and one another
  let tags = []
  const layer = document.createElement('div')
  layer.className = 'labels3'
  // the 2D view is the one that reads out; these repeat it
  layer.setAttribute('aria-hidden', 'true')
  host.appendChild(layer)
  const labels = new Map()
  const v = new THREE.Vector3()

  // Why compared before writing: most edits change no text, and the DOM is the slow part
  function label(key, className, text, small) {
    let el = labels.get(key)
    if (!el) {
      el = document.createElement('div')
      el.append(document.createElement('b'), document.createElement('span'))
      layer.appendChild(el)
      labels.set(key, el)
    }
    if (el.className !== className) el.className = className
    if (el.firstChild.textContent !== text) el.firstChild.textContent = text
    if (el.lastChild.textContent !== small) el.lastChild.textContent = small
    return el
  }

  function at(el, camera, x, y, z, width, height) {
    v.set(x, y, z).project(camera)
    el.hidden = v.z > 1
    const [sx, sy] = [Math.round(((v.x + 1) / 2) * width), Math.round(((1 - v.y) / 2) * height)]
    move(el, sx, sy)
    return [sx, sy]
  }

  // Why apart from at(): the pass below moves a name again without projecting its part again
  function move(el, x, y) {
    el.style.transform = `translate(${x}px, ${y}px)`
  }

  function update({ parts, paths, zones, camera, width, height, pxPerUnit, selected, zone: chosen, hovered, states, load, connecting }) {
    const seen = new Set()
    tags = []
    const crowded = pxPerUnit < crowdedPx
    for (const part of parts.values()) {
      const full = load?.get(part.id)
      // Why a part that ran short keeps its name when far out: its state is what the reader came to see
      const marked = part.id === selected || part.id === hovered || states[part.id] || (full && full.state !== 'fine')
      if (crowded && !marked) continue
      const { title, sizes, serves } = part.look
      const state = `${states[part.id] ? ` ${states[part.id]}` : ''}${full ? ` in-${full.state}` : ''}`
      const el = label(`p${part.id}`, `tag3${state}${part.id === selected ? ' on' : ''}`, title, full?.word ?? [sizes, serves].filter(Boolean).join(' · '))
      at(el, camera, part.x, part.model.top + LABEL_LIFT, part.z, width, height)
      tags.push({ el, part })
      seen.add(`p${part.id}`)
      // Why none while Connect waits, as in 2D: a press on the dot is not a drag from it then, and it lies over the next part
      if (part.id === selected && !connecting) {
        // Why an element in the label layer: it follows the camera, and it alone takes the pointer
        const handle = label('handle', 'handle3', '', '')
        handle.dataset.handle = part.id
        handle.title = 'Drag to connect'
        at(handle, camera, part.x + 1.05, part.model.top / 2, part.z, width, height)
        seen.add('handle')
      }
    }
    for (const [id, zone] of zones) {
      const el = label(`z${id}`, id === chosen ? 'zone3 on' : 'zone3', zone.name, '')
      at(el, camera, zone.corner[0], 0.02, zone.corner[1], width, height)
      seen.add(`z${id}`)
      if (id !== chosen) continue
      // the four corners that resize it
      for (const [i, sx, sz] of [[0, -1, -1], [1, 1, -1], [2, -1, 1], [3, 1, 1]]) {
        const corner = label(`c${i}`, 'corner3', '', '')
        at(corner, camera, zone.box.x + (sx * zone.box.w) / 2, 0.02, zone.box.z + (sz * zone.box.d) / 2, width, height)
        seen.add(`c${i}`)
      }
    }
    for (const [key, el] of labels) {
      if (seen.has(key)) continue
      el.remove()
      labels.delete(key)
    }
    if (crowdedPx === 0) clearOfParts({ paths, zones, camera, width, height })
  }

  // the rectangle on screen around a box in the scene
  function onScreen(camera, width, height, [x0, y0, z0], [x1, y1, z1]) {
    const box = [Infinity, Infinity, -Infinity, -Infinity]
    for (const x of [x0, x1])
      for (const y of [y0, y1])
        for (const z of [z0, z1]) {
          v.set(x, y, z).project(camera)
          const sx = ((v.x + 1) / 2) * width
          const sy = ((1 - v.y) / 2) * height
          box[0] = Math.min(box[0], sx)
          box[1] = Math.min(box[1], sy)
          box[2] = Math.max(box[2], sx)
          box[3] = Math.max(box[3], sy)
        }
    return box
  }

  // Why from the built pieces: a flat part and a tall one then both get their name just clear of them, at any angle and zoom.
  // Only for the read-only drawing, whose names are never hidden for room
  function clearOfParts({ paths, zones, camera, width, height }) {
    const boxed = tags.map(({ el, part }) => {
      const box = new THREE.Box3()
      for (const mesh of part.model.hits) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        box.union(mesh.geometry.boundingBox)
      }
      const { min, max } = box
      // Why both sizes read here, before any pill moves: reading after a write makes the browser lay out again each time
      return { el, w: el.firstChild.offsetWidth, h: el.firstChild.offsetHeight, box: onScreen(camera, width, height, [part.x + min.x, 0, part.z + min.z], [part.x + max.x, max.y, part.z + max.z]) }
    })
    const heads = [...paths.values()].map(({ objects: [, { position: p }] }) => onScreen(camera, width, height, [p.x - HEAD, 0, p.z - HEAD], [p.x + HEAD, 0.1, p.z + HEAD]))
    // zone names and anything drawn over the stage, such as the zoom buttons, keep their room
    const origin = layer.getBoundingClientRect()
    const taken = [...[...zones.keys()].map((id) => labels.get(`z${id}`).firstChild), ...(host.parentElement?.querySelectorAll('[data-over]') ?? [])].map((el) => {
      const r = el.getBoundingClientRect()
      return [r.left - origin.left, r.top - origin.top, r.right - origin.left, r.bottom - origin.top]
    })
    placePills(boxed, { width, height, heads, taken }).forEach(([x, y], i) => {
      // the style hangs the pill above its point, so the point is the pill's lower edge
      move(boxed[i].el, x, Math.round(y + boxed[i].h / 2))
    })
  }

  // the id of the part whose name is under the pointer, or null: a name is a part of its part, not of the floor behind it
  function partAt(x, y) {
    let top = null
    // Why the page's order and not that of `tags`: a name dropped when far out is added again at the end, and so is painted over the others
    for (const { el, part } of tags) {
      // Why both lines: the second ("full", the sizes) is as much the name as the first, and a click on it fell through
      const over = !el.hidden && [...el.children].some((line) => {
        const r = line.getBoundingClientRect()
        return r.width > 0 && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
      })
      // 4: DOCUMENT_POSITION_FOLLOWING, which Node has no name for in the tests
      if (over && (!top || top.el.compareDocumentPosition(el) & 4)) top = { el, id: part.id }
    }
    return top?.id ?? null
  }

  const dispose = () => {
    labels.clear()
    layer.remove()
  }
  return { update, partAt, dispose }
}
