import { Icon } from '../shell/icons.jsx'

// Why one button: every panel can fill the screen, and the same press brings it back
export const FullButton = ({ name, full, onFull }) => (
  <button type="button" className="icon maxbtn" aria-label={`Full screen: ${name}`} title="Full screen" aria-pressed={full} onClick={onFull}>
    <Icon name={full ? 'min' : 'max'} />
  </button>
)

// Why one frame: the three panels share the header bar and the full screen behaviour
export const Panel = ({ kind, label, full, hidden, head, foot, children }) => (
  <section className={full ? `panel ${kind} max` : `panel ${kind}`} aria-label={label} hidden={hidden}>
    <div className="phead">{head}</div>
    {children}
    {foot && <div className="pfoot">{foot}</div>}
  </section>
)
