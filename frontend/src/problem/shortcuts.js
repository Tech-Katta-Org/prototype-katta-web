// shortcuts: the problem page's keyboard shortcuts (FRONTEND.md 4.2) as one pure decision, so the rules are tested and the page only acts on the answer.
// Ctrl/Cmd + ' runs, Ctrl/Cmd + Enter submits, Ctrl/Cmd + S saves now. They are listed in Settings (F6) from SHORTCUTS, so the list and the keys cannot drift.

export const SHORTCUTS = Object.freeze([
  { action: 'run', keys: "Ctrl/Cmd + '", label: 'Run for HLD (LLD with Code each part)' },
  { action: 'submit', keys: 'Ctrl/Cmd + Enter', label: 'Submit for HLD (LLD with Code each part)' },
  { action: 'save', keys: 'Ctrl/Cmd + S', label: 'Save now' },
  { action: 'undo', keys: 'Ctrl/Cmd + Z', label: 'Undo' },
  { action: 'redo', keys: 'Ctrl/Cmd + Shift + Z', label: 'Redo' },
  // handled by the code editor itself (Monaco, on the LLD screen), never by the page: Tab indents there, so this is the keyboard way out of it
  { action: 'tabout', keys: 'Ctrl + M', label: 'In the LLD code editor: let Tab leave it (press again for Tab to indent)' },
])

// The action for a keydown event ({ key, ctrlKey, metaKey, altKey, shiftKey }), or null. Ctrl on Windows and Linux, Cmd on a Mac: either counts. Alt and
// Shift variants are other shortcuts (the browser's or the editor's), so they are not claimed. `key` is compared lower-cased because Caps Lock reports "S".
export const shortcutFor = (e) => {
  if (!(e.ctrlKey || e.metaKey) || e.altKey) return null
  const k = String(e.key).toLowerCase()
  // Undo and Redo (FRONTEND.md 5.4): Z undoes, Shift + Z redoes, and Ctrl + Y is Windows' other spelling of redo. The rest below must not have Shift held.
  if (k === 'z') return e.shiftKey ? 'redo' : 'undo'
  if (k === 'y' && !e.shiftKey) return 'redo'
  if (e.shiftKey) return null
  if (k === "'") return 'run'
  if (k === 'enter') return 'submit'
  if (k === 's') return 'save'
  return null
}
