// DescriptionBox: the free-text description of one part (FRONTEND.md 6.1). Never judged: it is the reader's own words about what
// the part is for, stored with the files (the `notes` map) and capped at 2 KB so a note can't grow without bound.
import { FILE_LIMITS, byteSize, clipBytes, stripControl } from './files.js'

export const DescriptionBox = ({ nodeId, files, setFiles, label = 'Description' }) => {
  const value = files.notes[nodeId] || ''
  const used = byteSize(value)
  const onChange = (e) => {
    // control characters are removed (the server refuses them) and the text is cut at the limit in bytes, which differs from
    // characters for anything but plain ASCII
    const clean = clipBytes(stripControl(e.target.value).text, FILE_LIMITS.noteBytes)
    setFiles((f) => ({ ...f, notes: { ...f.notes, [nodeId]: clean } }))
  }
  return (
    <label className="field">
      <span>{label}</span>
      <textarea aria-label={label} rows={5} value={value} onChange={onChange} placeholder="What is this part for? Only you see this; it is never judged." />
      <span className="muted small">{used.toLocaleString()} / {FILE_LIMITS.noteBytes.toLocaleString()} bytes</span>
    </label>
  )
}
