import { useEffect, useRef } from 'react'
import { Icon } from '../shell/icons.jsx'

// Why the browser's popover: Escape, outside click, focus order and focus return come with it
export function Dropdown({ id, icon, name, on, label, groups }) {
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
    // once the page moves it would hang in the wrong place
    const shut = () => box.matches(':popover-open') && box.hidePopover()
    box.addEventListener('beforetoggle', place)
    addEventListener('scroll', shut, { passive: true })
    addEventListener('resize', shut)
    return () => {
      box.removeEventListener('beforetoggle', place)
      removeEventListener('scroll', shut)
      removeEventListener('resize', shut)
    }
  }, [])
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
