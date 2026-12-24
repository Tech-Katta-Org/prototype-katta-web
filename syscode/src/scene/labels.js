// Why HTML over the canvas: names stay sharp in the page's own font and tokens, at any zoom
import * as THREE from 'three'
import './scene.css'

// below this many pixels per scene unit names would only cover each other, so only the marked parts keep theirs
const CROWDED_PX = 22
// a name pill's height with its border, in px
const PILL = 19

// Why `crowdedPx` can be 0: a small read-only drawing must name every part, however far out it is
export function makeLabels(host, crowdedPx = CROWDED_PX) {
  // where each part's name went, so that names shown at every zoom can then be moved off one another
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

  function update({ parts, zones, camera, width, height, pxPerUnit, selected, zone: chosen, hovered, states }) {
    const seen = new Set()
    tags = []
    const crowded = pxPerUnit < crowdedPx
    for (const part of parts.values()) {
      const marked = part.id === selected || part.id === hovered || states[part.id]
      if (crowded && !marked) continue
      const { title, sizes, serves } = part.look
      const state = states[part.id] ? ` ${states[part.id]}` : ''
      const el = label(`p${part.id}`, `tag3${state}${part.id === selected ? ' on' : ''}`, title, [sizes, serves].filter(Boolean).join(' · '))
      const [x, y] = at(el, camera, part.x, part.model.top + 0.25, part.z, width, height)
      tags.push({ el, x, y })
      seen.add(`p${part.id}`)
      if (part.id === selected) {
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
    if (crowdedPx === 0) apart()
  }

  // Why upwards, from the lowest name: a name then never drops onto the part under it. Only for names that are never hidden for room
  function apart() {
    const placed = []
    for (const tag of tags.sort((a, b) => b.y - a.y)) {
      tag.w = tag.el.firstChild.offsetWidth
      let hit
      while ((hit = placed.find((o) => Math.abs(o.x - tag.x) < (o.w + tag.w) / 2 + 2 && Math.abs(o.y - tag.y) < PILL))) tag.y = hit.y - PILL
      placed.push(tag)
      move(tag.el, tag.x, tag.y)
    }
  }

  const dispose = () => {
    labels.clear()
    layer.remove()
  }
  return { update, dispose }
}
