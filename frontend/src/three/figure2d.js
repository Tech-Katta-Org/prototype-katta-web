// The flat look of a 3D system: the same parts in the same pastels, seen from straight above, as plain SVG (no WebGL, no motion).
// Ported from tech.katta.cc's figure2d.js (FRONTEND.md 3.3, 5.3). It is the landing's fallback when the browser has no WebGL, the reader chose 2D,
// less motion was asked for or the graphics context was lost, so it must say everything the scene says: names, states, pinned labels and questions.
import { KIND_PASTEL } from './palette.js'

// one escape for every string that reaches the markup: part names and labels are data, and the figure is injected as HTML
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// the outline colours match the 3D glows (world.js TONE), so a part that is busy or failing reads the same in both views
const TONE = { ok: '#2FA36B', warn: '#F5A524', alert: '#F23B3B' }
// one grid unit in px: wide enough that two neighbouring parts and their names never touch
const U = 58
const PAD = 1.3

/** where a part is drawn, in the figure's own pixels (one place, so the lines, the boxes and the tests agree) */
export const layoutOf = (system) => {
  const parts = Object.entries(system?.parts || {})
  if (!parts.length) return null
  const xs = parts.map(([, p]) => p.x)
  const zs = parts.map(([, p]) => p.z)
  const x0 = Math.min(...xs) - PAD
  const z0 = Math.min(...zs) - PAD
  const w = (Math.max(...xs) - Math.min(...xs) + 2 * PAD) * U
  const h = (Math.max(...zs) - Math.min(...zs) + 2 * PAD) * U
  return { w, h, at: (p) => [(p.x - x0) * U, (p.z - z0) * U] }
}

/**
 * system: { parts: {id: {kind, x, z, name}}, paths: {id: [from, to]} }
 * state:  { parts: {id: 'ok'|'warn'|'alert'|'dim'|'hidden'}, paths: {id: 'dim'}, labels: {id: [value, tone, text]} }  (the same shape the 3D takes)
 * opts:   interactive makes every part a real button (data-part) so a keyboard or a tap can open its card; label is the figure's accessible name
 */
export function svgFigure(system, state = {}, { interactive = false, label = '' } = {}) {
  const lay = layoutOf(system)
  if (!lay) return ''
  const { w, h, at } = lay
  const hidden = (id) => state.parts?.[id] === 'hidden'
  // paths follow the 3D: horizontal at the first part's row, then along the second part's column; one that touches a hidden part is not drawn
  const lines = Object.entries(system.paths || {}).map(([id, [a, b]]) => {
    const A = system.parts[a]
    const B = system.parts[b]
    if (!A || !B || hidden(a) || hidden(b) || state.paths?.[id] === 'dim') return ''
    const [ax, ay] = at(A)
    const [bx, by] = at(B)
    const tone = state.parts?.[b] === 'alert' || state.parts?.[a] === 'alert' ? TONE.alert : 'var(--ink-3)'
    return `<polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${bx.toFixed(1)},${ay.toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}" fill="none" stroke="${tone}" stroke-width="2.4" stroke-dasharray="4 8" stroke-linecap="round" opacity=".7"/>`
  }).join('')
  const boxes = Object.entries(system.parts).map(([id, p]) => {
    const st = state.parts?.[id]
    if (st === 'hidden') return ''
    const [cx, cy] = at(p)
    const pastel = KIND_PASTEL[p.kind] || 'lilac'
    const tone = TONE[st]
    const l = state.labels?.[id]
    const title = (l && l[2]) || p.name || p.kind
    const value = l && l[0] ? `<text x="${cx.toFixed(1)}" y="${(cy + 68).toFixed(1)}" text-anchor="middle" font-size="17" font-weight="700" fill="${l[1] && TONE[l[1]] ? TONE[l[1]] : 'var(--ink-2)'}">${esc(l[0])}</text>` : ''
    const shape = `<rect x="${(cx - 36).toFixed(1)}" y="${(cy - 24).toFixed(1)}" width="72" height="48" rx="12" fill="var(--${pastel})" stroke="${tone || `var(--${pastel}-edge)`}" stroke-width="${tone ? 4 : 2}"/>`
    const text = `<text x="${cx.toFixed(1)}" y="${(cy + 46).toFixed(1)}" text-anchor="middle" font-size="18" fill="var(--ink-2)">${esc(title)}</text>${value}`
    // dim parts stay in place, quieter, as in 3D (a legend chip picks the parts it names and dims the rest)
    const dim = st === 'dim' ? ' opacity=".3"' : ''
    // a part is the reader's way to its card, so with a keyboard it must be reachable and say what it is
    return interactive
      ? `<g data-part="${esc(id)}" role="button" tabindex="0" aria-label="${esc(`${p.name || p.kind}: what it does`)}"${dim}>${shape}${text}</g>`
      : `<g${dim}>${shape}${text}</g>`
  }).join('')
  const names = [...new Set(Object.values(system.parts).map((p) => p.name || p.kind))].join(', ')
  return `<svg viewBox="0 0 ${w.toFixed(0)} ${(h + 40).toFixed(0)}" role="${interactive ? 'group' : 'img'}" aria-label="${esc(label || `Diagram of the system: ${names}`)}" xmlns="http://www.w3.org/2000/svg">${lines}${boxes}</svg>`
}
