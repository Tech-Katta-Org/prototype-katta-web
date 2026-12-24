import { useEffect, useRef } from 'react'
import { Icon } from '../shell/icons.jsx'

// the gap kept to the screen's edge
const EDGE = 8

// Why the browser's popover: Escape, outside click, focus order and focus return come with it
export function Dropdown({ id, icon, name, on, label, groups }) {
  const { button, pop } = usePlaced()
  return (
    <>
      <button ref={button} type="button" className={on ? 'round on' : 'round'} popovertarget={id} aria-label={name} title={name}>
        <Icon name={icon} />
      </button>
      <div ref={pop} id={id} className="drop" popover="auto" aria-label={label}>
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

// Why shared: the top bar's Learn menu is the same kind of box and must be placed the same way
export function usePlaced() {
  const button = useRef(null)
  const pop = useRef(null)
  useEffect(() => {
    const box = pop.current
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
    // once the page moves it would hang in the wrong place
    const shut = () => box.matches(':popover-open') && box.hidePopover()
    box.addEventListener('beforetoggle', place)
    box.addEventListener('toggle', keepInside)
    addEventListener('scroll', shut, { passive: true })
    addEventListener('resize', shut)
    return () => {
      box.removeEventListener('beforetoggle', place)
      box.removeEventListener('toggle', keepInside)
      removeEventListener('scroll', shut)
      removeEventListener('resize', shut)
    }
  }, [])
  return { button, pop }
}
