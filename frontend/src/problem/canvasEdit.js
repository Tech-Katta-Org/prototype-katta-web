// canvasEdit: what one change to the canvas document does to the workspace record (ctx), split out of useWorkspace so the "is this an edit?" rule is tested without React.

// Apply `updater` (a function of the current document, or the new document) to ctx.canvas and return the new document, or null when nothing changed.
// `quiet` marks a camera move the app made on its own (the auto-pan that clears the part card): the document takes it, but it is not an edit by the person, so it
// must not mark the canvas edited, rewrite the local draft or tell the saver (which would call the design changed, since the camera is part of the saved text and start an autosave).
// Why not skipping the update altogether: the new view still has to be the document's, or the next render would snap the camera back; it rides along with the next real edit.
export const applyCanvasEdit = (ctx, updater, { quiet = false } = {}) => {
  // ctx.persist exists once the page has read this device's copy (it may wait for an earlier flush); nothing is editable before
  if (!ctx || ctx.dead || !ctx.persist) return null
  const next = typeof updater === 'function' ? updater(ctx.canvas) : updater
  if (next === ctx.canvas) return null
  ctx.canvas = next
  if (quiet) return next
  ctx.edited.canvas = true
  ctx.persist()
  if (ctx.saver) ctx.saver.edit('canvas', next)
  return next
}
