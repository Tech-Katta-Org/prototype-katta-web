// Why this file: the row that picks one machine of a part. A design has copies and standbys as backups, and the reader must see what each did
import { useEffect, useRef } from 'react'
import { MACHINE_WORDS } from './read.js'

// `machine`: the one that is shown, or null for all of them together
export function MachineChoice({ part, machine, onChoose }) {
  const names = [null, ...part.machines.map((one) => one.name)]
  const row = useRef(null)
  // Why: with forty copies, or on a phone, the chosen one can stand outside the row's own view. Never the page itself
  useEffect(() => {
    const [box, on] = [row.current, row.current?.querySelector('[aria-checked=true]')]
    if (!box || !on) return
    const [out, own] = [box.getBoundingClientRect(), on.getBoundingClientRect()]
    if (own.left < out.left || own.right > out.right) box.scrollLeft += own.left - out.left - 8
    if (own.top < out.top || own.bottom > out.bottom) box.scrollTop += own.top - out.top - 8
  }, [machine, part])
  // Why one stop for Tab and arrows within: forty copies would be forty presses on the way to the curves
  const keys = (event) => {
    const at = names.indexOf(machine?.name ?? null)
    const next = { ArrowLeft: at - 1, ArrowUp: at - 1, ArrowRight: at + 1, ArrowDown: at + 1, Home: 0, End: names.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChoose(names[(next + names.length) % names.length])
    requestAnimationFrame(() => row.current?.querySelector('[aria-checked=true]')?.focus())
  }
  const chip = (name, state, words) => {
    const on = name === (machine?.name ?? null)
    return (
      <button key={name ?? ''} type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1} className={`in-chip in-${state}`} onClick={() => onChoose(name)}>
        <b>{words}</b>
        {name !== null && state && <span>{MACHINE_WORDS[state]}</span>}
      </button>
    )
  }
  return (
    <div ref={row} className="in-machines" role="radiogroup" aria-label={`All of ${part.name}, or one of them`} onKeyDown={keys}>
      {chip(null, '', 'All')}
      {part.machines.map((one) => chip(one.name, one.state, one.name))}
    </div>
  )
}
