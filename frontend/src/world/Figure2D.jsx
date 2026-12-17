// Figure2D: draws figure2d.js's layout as SVG, the story's and the glimpse's flat view. SVG (not a picture) so the colours follow the theme through
// the CSS variables, parts are real buttons a keyboard can reach, and a screen reader gets names (FRONTEND.md 8).
import { describeSystem, figureLayout } from './figure2d.js'

// onPick(id, rect) is called with the part's screen rectangle, so a card can sit beside it as it does next to a 3D part.
// pulseId marks one part with a pulsing ring (the "tap me" hint) until the page stops passing it.
export const Figure2D = ({ system, state, onPick, pulseId, className = '' }) => {
  const layout = figureLayout(system, state)
  if (!layout) return null
  const pick = (id, el) => onPick && onPick(id, el.getBoundingClientRect())
  return (
    <svg className={`fig2d ${className}`} viewBox={`0 0 ${layout.width.toFixed(0)} ${layout.height.toFixed(0)}`} role="group" aria-label={describeSystem(system, state)} xmlns="http://www.w3.org/2000/svg">
      {layout.lines.map((l) => (
        <line key={l.id} className={`fig-line${l.tone ? ` tone-${l.tone}` : ''}`} x1={l.x1} y1={l.y1} x2={l.x2} y2={l.y2} />
      ))}
      {layout.boxes.map((b) => (
        <g
          key={b.id}
          className={`fig-part tone-${b.tone || 'none'}${pulseId === b.id ? ' pulse' : ''}`}
          role={onPick ? 'button' : undefined}
          tabIndex={onPick ? 0 : undefined}
          aria-label={onPick ? `${b.name}${b.value ? `: ${b.value}` : ''}${b.question ? `. ${b.question}` : ''}. Show what it does` : undefined}
          onClick={onPick ? (e) => pick(b.id, e.currentTarget) : undefined}
          onKeyDown={onPick ? (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick(b.id, e.currentTarget)) : undefined}
        >
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx="9" style={{ fill: `var(--${b.pastel})`, '--edge': `var(--${b.pastel}-edge)` }} />
          <text x={b.cx} y={b.cy + 34} textAnchor="middle" className="fig-name">{b.name}</text>
          {b.question && (
            <g className="fig-ask" aria-hidden="true">
              <circle cx={b.x + b.w} cy={b.y} r="10" />
              <text x={b.x + b.w} y={b.y + 4} textAnchor="middle">?</text>
            </g>
          )}
          {b.value && <text x={b.cx} y={b.cy + 51} textAnchor="middle" className="fig-value">{b.value}</text>}
        </g>
      ))}
    </svg>
  )
}
