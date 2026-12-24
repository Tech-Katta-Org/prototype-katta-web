// Why HTML over the canvas: names stay sharp in the page's own font and tokens, at any zoom
import * as THREE from 'three'
import './scene.css'

// below this many pixels per scene unit names would only cover each other, so only the marked parts keep theirs
const CROWDED_PX = 22

export function makeLabels(host) {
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
    el.style.transform = `translate(${Math.round(((v.x + 1) / 2) * width)}px, ${Math.round(((1 - v.y) / 2) * height)}px)`
  }

  function update({ parts, zones, camera, width, height, pxPerUnit, selected, hovered, states }) {
    const seen = new Set()
    const crowded = pxPerUnit < CROWDED_PX
    for (const part of parts.values()) {
      const marked = part.id === selected || part.id === hovered || states[part.id]
      if (crowded && !marked) continue
      const { title, sizes, serves } = part.look
      const state = states[part.id] ? ` ${states[part.id]}` : ''
      const el = label(`p${part.id}`, `tag3${state}${part.id === selected ? ' on' : ''}`, title, [sizes, serves].filter(Boolean).join(' · '))
      at(el, camera, part.x, part.model.top + 0.25, part.z, width, height)
      seen.add(`p${part.id}`)
    }
    for (const [id, zone] of zones) {
      const el = label(`z${id}`, 'zone3', zone.name, '')
      at(el, camera, zone.corner[0], 0.02, zone.corner[1], width, height)
      seen.add(`z${id}`)
    }
    for (const [key, el] of labels) {
      if (seen.has(key)) continue
      el.remove()
      labels.delete(key)
    }
  }

  const dispose = () => {
    labels.clear()
    layer.remove()
  }
  return { update, dispose }
}
