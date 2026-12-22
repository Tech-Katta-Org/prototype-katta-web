// canvasEdit: what one change to the canvas document does to the workspace record (ctx), split out of useWorkspace so the "is this an edit?" rule is tested without React.

// Apply `updater` (a function of the current document, or the new document) to ctx.canvas and return the new document, or null when nothing changed.
// `quiet` marks a camera move the app made on its own (the auto-pan that clears the part card): the document takes it, but it is not an edit by the person, so it
// must not mark the canvas edited, rewrite the local draft or tell the saver (which would call the design changed, since the camera is part of the saved text and start an autosave).
// It may also be a function of the new document, for a change whose quietness depends on what it produced (useHld's caller rename of the untouched starting kit).
// Why not skipping the update altogether: the new view still has to be the document's, or the next render would snap the camera back; it rides along with the next real edit.
// `whenLoaded` is for a change the app makes by itself that must land on the server's canvas and not on the local one before it: nothing happens (the updater is not even called)
// until the load of THIS ctx has finished (`ctx.loaded`, set where the workspace turns ready). Why here and not in the caller: a caller's own idea of "ready" comes from a
// render, and in the render where the problem or the account changed it still belongs to the previous one, while `ctx` is already the new one.
export const applyCanvasEdit = (ctx, updater, { quiet = false, whenLoaded = false } = {}) => {
  // ctx.persist exists once the page has read this device's copy (it may wait for an earlier flush); nothing is editable before
  if (!ctx || ctx.dead || !ctx.persist) return null
  if (whenLoaded && !ctx.loaded) return null
  const next = typeof updater === 'function' ? updater(ctx.canvas) : updater
  if (next === ctx.canvas) return null
  ctx.canvas = next
  if (typeof quiet === 'function' ? quiet(next) : quiet) return next
  ctx.edited.canvas = true
  ctx.persist()
  if (ctx.saver) ctx.saver.edit('canvas', next)
  return next
}
