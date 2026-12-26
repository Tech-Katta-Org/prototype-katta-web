// Why one shell for both lists (the problem list and a contest's): a modal dialog, so the browser traps focus and closes on Escape
import { useEffect, useRef } from 'react'

// `focus` is the ref of what takes focus on opening; `children` gets the way to close
export function SideDialog({ labelledby, onClose, focus, children }) {
  const dialog = useRef(null)
  useEffect(() => {
    dialog.current.showModal()
    focus.current?.focus()
  }, [])
  const close = () => dialog.current.close()
  return (
    // a press on the scrim lands on the dialog itself
    <dialog ref={dialog} className="drawer" aria-labelledby={labelledby} onClose={onClose} onClick={(e) => e.target === e.currentTarget && close()}>
      {children(close)}
    </dialog>
  )
}
