import { useEffect, useRef } from 'react'
import { Icon } from '../shell/icons.jsx'

// the gap kept to the screen's edge
const EDGE = 8

// Why the browser's popover: Escape, outside click, focus order and focus return come with it
// Why `sheet`: with little room the same box stands at the foot of the screen
export function Dropdown({ id, icon, name, on, label, groups, sheet }) {
  const { button, pop } = usePlaced(sheet)
  return (
    <>
      <button ref={button} type="button" className={on ? 'round on' : 'round'} popovertarget={id} aria-label={name} title={name}>
        <Icon name={icon} />
      </button>
      <div ref={pop} id={id} className={sheet ? 'drop sheet' : 'drop'} popover="auto" aria-label={label}>
        {sheet && <SheetHead id={id} name={name} />}
        {groups.map(({ legend, options, value, pick }) => (
          <fieldset key={legend}>
            <legend>{legend}</legend>
            <div>
              {options.map(([v, text]) => (
                <button key={v} type="button" className="opt" aria-pressed={value === v} onClick={() => pick(v)}>
                  {text}
                </button>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
    </>
  )
}

// Why a name and a close button: a sheet covers its button, and a finger has no Escape key
const SheetHead = ({ id, name }) => (
  <header className="sheethead">
    <h2>{name}</h2>
    <button type="button" className="round" aria-label="Close" popovertarget={id} popovertargetaction="hide">
      <Icon name="x" />
    </button>
  </header>
)

// Why: what has its own place beside the list on a laptop is one press away here. `children` gets `close`, for a choice that ends the visit
// Why a word without an icon given: "Concepts" and "Companies" have no picture that everybody reads
export function Sheet({ id, icon, name, title = name, on, children }) {
  const { button, pop } = usePlaced(true)
  // Why focus by hand: Safari does not focus what is tapped, so the browser may not give it back
  const close = () => {
    pop.current.hidePopover()
    button.current.focus()
  }
  return (
    <>
      <button ref={button} type="button" className={`${icon ? 'round' : 'pill'}${on ? ' on' : ''}`} popovertarget={id} aria-label={name} title={name}>
        {icon ? <Icon name={icon} /> : name}
      </button>
      <div ref={pop} id={id} className="drop sheet" popover="auto" aria-label={title}>
        <SheetHead id={id} name={title} />
        {children(close)}
      </div>
    </>
  )
}

// Why shared: the top bar's Learn menu is the same kind of box and must be placed the same way
export function usePlaced(sheet) {
  const button = useRef(null)
  const pop = useRef(null)
  useEffect(() => {
    const box = pop.current
    // once the page moves, or a box turns into a sheet or back, an open one would be in the wrong place
    const shut = () => box.matches(':popover-open') && box.hidePopover()
    // CSS places a sheet, and it stays through a scroll or a resize (the address bar of a phone resizes the window)
    if (sheet) return shut
    // the popover sits in the top layer, so it is placed under its button by hand
    const place = (event) => {
      if (event.newState !== 'open') return
      const r = button.current.getBoundingClientRect()
      box.style.top = `${r.bottom + 8}px`
      box.style.left = `${r.left}px`
    }
    // only an open box has a width, so a narrow screen's correction waits for `toggle`
    const keepInside = (event) => {
      if (event.newState !== 'open') return
      const wanted = button.current.getBoundingClientRect().left
      // measured at the left edge, because near the right edge the box is squeezed
      box.style.left = `${EDGE}px`
      box.style.left = `${Math.max(EDGE, Math.min(wanted, innerWidth - box.offsetWidth - EDGE))}px`
    }
    box.addEventListener('beforetoggle', place)
    box.addEventListener('toggle', keepInside)
    addEventListener('scroll', shut, { passive: true })
    addEventListener('resize', shut)
    return () => {
      box.removeEventListener('beforetoggle', place)
      box.removeEventListener('toggle', keepInside)
      removeEventListener('scroll', shut)
      removeEventListener('resize', shut)
      shut()
      box.style.top = box.style.left = ''
    }
  }, [sheet])
  return { button, pop }
}
