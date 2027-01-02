import { Icon } from './shell/icons.jsx'

// Why one component: every tab list has the same arrow, Home and End keys and roving focus
export function Tabs({ label, tabs, value, onChange, panel }) {
  // Why the first when none is chosen: what is shown may be opened from elsewhere, and the line must stay reachable by Tab
  const reached = tabs.some((t) => t.id === value) ? value : tabs[0]?.id
  const keys = (event) => {
    const at = tabs.findIndex((t) => t.id === value)
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1 + tabs.length, Home: 0, End: tabs.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(tabs[next % tabs.length].id)
    event.currentTarget.children[next % tabs.length].focus()
  }
  return (
    <div role="tablist" aria-label={label} onKeyDown={keys}>
      {tabs.map(({ id, text, icon, count }) => (
        // `panel` is for lists that filter one panel instead of switching panels
        <button key={id} type="button" role="tab" id={`tab-${id || 'all'}`} aria-controls={panel ?? `pane-${id}`} aria-selected={id === value} tabIndex={id === reached ? 0 : -1} onClick={() => onChange(id)}>
          {icon && <Icon name={icon} />}
          <span>{text}</span>
          {count !== undefined && <em>{count}</em>}
        </button>
      ))}
    </div>
  )
}
