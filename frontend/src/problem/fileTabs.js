// fileTabs: which tabs the design panel shows. The Canvas tab is always first and cannot be closed; each opened file is a tab
// after it (FRONTEND.md 4.4). Pure state transitions, so the rules for closing and for files that disappear are tests.
export const CANVAS = 'canvas'
export const initialTabs = () => ({ open: [], active: CANVAS })

// opening a file that is already open only switches to it
export const openTab = (s, path) => ({ open: s.open.includes(path) ? s.open : [...s.open, path], active: path })

// closing the tab you are on goes to its left neighbour (the Canvas if it was the first file), as an editor does
export const closeTab = (s, path) => {
  const i = s.open.indexOf(path)
  if (i < 0) return s
  const open = s.open.filter((p) => p !== path)
  return { open, active: s.active === path ? (i > 0 ? open[i - 1] : CANVAS) : s.active }
}

export const selectTab = (s, id) => (id === CANVAS || s.open.includes(id) ? { ...s, active: id } : s)

// a file that no longer exists (Start over, a rename, taking the server's copy) must not leave a tab on nothing
export const pruneTabs = (s, exists) => {
  const open = s.open.filter((p) => exists(p))
  if (open.length === s.open.length) return s
  return { open, active: open.includes(s.active) ? s.active : CANVAS }
}

// a rename keeps the tab: the same place in the row under the new name
export const renameTab = (s, from, to) =>
  s.open.includes(from) ? { open: s.open.map((p) => (p === from ? to : p)), active: s.active === from ? to : s.active } : s
