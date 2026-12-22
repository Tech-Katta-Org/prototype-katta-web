// The one Node global the LLD judge uses while it judges: Buffer.byteLength (load/workspace.js, the file size limit). A worker has no Buffer.
// Why only this: the judge uses nothing else of it, and a fuller stand-in would hide a new use that was never tried in a browser.
if (!globalThis.Buffer) {
  const encoder = new TextEncoder()
  globalThis.Buffer = { byteLength: (text) => encoder.encode(text).length }
}
