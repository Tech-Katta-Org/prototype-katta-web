// Panel: one white card of the problem page with its own tab bar (FRONTEND.md 4.1, 4.3): tabs on the left, then page-specific actions, then full size
// and collapse at the right end, as on LeetCode. A double-click on the tab bar makes it full size. Folded, the card becomes a thin bar that opens on click.
// The contents stay mounted while folded (hidden by CSS): unmounting the canvas would throw away its camera and selection.
import { Icon } from '../shell/icons.jsx'

export const Panel = ({ id, title, tabs, active, onTab, actions, folded, isFull, onFold, onFull, onOpen, className = '', children }) => {
  // a double-click on a button is two clicks on that button, not a request for full size, so only the empty part of the bar counts
  const onDouble = (e) => {
    if (e.target.closest('button, a, input, select')) return
    onFull(id)
  }
  return (
    <section className={`panel panel-${id} ${folded ? 'is-folded' : ''} ${className}`} aria-label={title}>
      {/* the folded bar: a real button so a keyboard opens it; the label is vertical on a side bar */}
      <button type="button" className="panel-bar" onClick={() => onOpen(id)} aria-label={`Open ${title}`} title={`Open ${title}`} hidden={!folded}>
        <span className="panel-bar-label">{title}</span>
        <span aria-hidden="true">▸</span>
      </button>
      <div className="panel-inner" hidden={folded}>
        <div className="panel-tabs" role="tablist" aria-label={`${title} tabs`} onDoubleClick={onDouble}>
          {tabs.map((t) => {
            const button = (
              <button key={t.id} type="button" role="tab" id={`tab-${id}-${t.id}`} aria-selected={active === t.id} aria-controls={`pane-${id}-${t.id}`} className={`tab ${active === t.id ? 'on' : ''}`} onClick={() => onTab(t.id)} title={t.title}>
                {t.label}
                {/* the state marks of a file tab (FRONTEND.md 4.4): a dot while it has unsaved changes, a red one while it has a compile error */}
                {t.dirty && <span className="tab-dot dirty" role="img" aria-label="Unsaved changes" />}
                {t.error && <span className="tab-dot error" role="img" aria-label="Has an error" />}
              </button>
            )
            // a closable tab is a pair of buttons (a button may not hold a button), joined by one frame so they look like one tab
            return t.onClose ? (
              <span key={t.id} className={`tab-pair ${active === t.id ? 'on' : ''}`}>
                {button}
                <button type="button" className="tab-close" onClick={t.onClose} aria-label={`Close ${t.label}`} title="Close">×</button>
              </span>
            ) : (
              button
            )
          })}
          <span className="grow" />
          {actions}
          <button type="button" className="icon-btn sm panel-full" onClick={() => onFull(id)} aria-pressed={isFull} aria-label={isFull ? `Leave full size (${title})` : `Full size: ${title}`} title={isFull ? 'Leave full size (Esc)' : 'Full size'}>
            <Icon name={isFull ? 'shrink' : 'expand'} size={16} />
          </button>
          <button type="button" className="icon-btn sm panel-fold" onClick={() => onFold(id)} aria-label={`Collapse ${title}`} title="Collapse">
            <Icon name="collapse" size={16} />
          </button>
        </div>
        <div className="panel-body">{children}</div>
      </div>
    </section>
  )
}
