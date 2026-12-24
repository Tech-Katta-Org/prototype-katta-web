import { useLayoutEffect, useRef } from 'react'

// Why a modal dialog, as the problem list: the browser traps focus, closes on Escape and gives the focus back
export function Dialog({ title, onClose, locked = false, children }) {
  const dialog = useRef(null)
  // Why a layout effect: closing while still on the page is what gives the focus back
  useLayoutEffect(() => {
    dialog.current.showModal()
    return () => dialog.current?.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      className="account"
      aria-label={title}
      // Why: Escape must not hide work that is still running
      onCancel={(event) => {
        event.preventDefault()
        if (!locked) onClose()
      }}
    >
      <h2>{title}</h2>
      {children}
    </dialog>
  )
}
