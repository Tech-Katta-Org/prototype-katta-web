// Why this file: what a press on the drawing does, in drawing units, so mouse and touch behave the same in 3D and 2D
import { moveTo } from './actions.js'
import { arrowRef, partRef, zoneRef } from './editor.js'
import { arrowAt, boxAt, moveZone, resizeZone, settleZones, zoneHit } from './zones.js'

let presses = 0

// `id` is the part under the press, `handle` the part whose connect handle it is, `point` the floor point or null.
// Answers { pan?, move(point), end(under, moved) }; `under` is the part under the release.
export function beginPress(editor, { id = null, handle = null, point, route }) {
  const { doc, selected, connecting } = editor.getState()
  const key = `drag:${++presses}`
  const nothing = () => {}
  // Why one sentence for all three ways: a press that draws nothing without a word looks broken
  const missed = 'No part there, so no arrow was made.'

  // Why one "link": a click on two parts and a drag between them are the same two presses
  const link = (from, fresh) => ({
    move: nothing,
    end(under, moved) {
      if (under && (under !== from || !fresh)) return editor.connectPress(under)
      // a press that stayed on its own part waits for the other end
      if (under) return
      // a drag let go over nothing gives the arrow up
      if (moved && fresh) editor.stopConnect()
      if (moved) editor.say(missed)
    },
  })
  if (handle) {
    editor.startConnect(handle)
    return link(handle, true)
  }
  if (id && connecting) {
    if (connecting.from) return link(connecting.from, false)
    editor.connectPress(id)
    return link(id, true)
  }
  if (id) {
    editor.select(partRef(id))
    const node = doc.nodes.find((n) => n.id === id)
    // the grabbed point stays under the pointer, not the part's middle
    const dx = point ? node.pos[0] - point[0] : 0
    const dz = point ? node.pos[2] - point[1] : 0
    return { move: (p) => p && moveTo(editor, id, p[0] + dx, p[1] + dz, key), end: nothing }
  }
  // Why a click beside a part changes nothing while the mode stays: it ended Connect unseen, and the next clicks drew no arrow
  if (connecting) {
    return {
      pan: true,
      move: nothing,
      end(_, moved) {
        if (moved) return
        if (!connecting.keep) editor.stopConnect()
        editor.say(connecting.keep ? 'No part there.' : missed)
      },
    }
  }

  const arrow = point && arrowAt(doc, point, route)
  const hit = point && !arrow && zoneHit(doc, point, selected?.kind === 'zone' ? selected.id : null)
  if (hit) {
    const zone = doc.groups.find((g) => g.id === hit.id)
    editor.select(zoneRef(hit.id))
    const [dx, dz] = [zone.pos[0] - point[0], zone.pos[2] - point[1]]
    return {
      move(p) {
        if (!p) return
        if (hit.at === 'corner') resizeZone(editor, hit.id, hit.sx, hit.sz, p[0], p[1], key)
        else moveZone(editor, hit.id, p[0] + dx, p[1] + dz, key)
      },
      end: (_, moved) => moved && settleZones(editor, key),
    }
  }
  // Why decided on release: a drag from here pans, only a click picks
  return {
    pan: true,
    move: nothing,
    end(_, moved) {
      if (moved) return
      if (arrow) return editor.select(arrowRef(...arrow))
      const box = point && boxAt(doc.groups, [point[0], 0, point[1]])
      editor.select(box ? zoneRef(box.id) : null)
    },
  }
}
