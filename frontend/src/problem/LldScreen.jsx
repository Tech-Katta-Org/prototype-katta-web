// LldScreen: the editor of the second screen (FRONTEND.md 6.4): the open file's editor, or a line asking for a file. The sidebar, the tabs and the bottom panel
// are LldLayout's and the file tree is FileTree's, so this file holds the editor only. The editor is FilePane's, behind its one lazy boundary, so replacing it
// later changes nothing here.
import { FilePane } from './FilePane.jsx'

export const LldScreen = ({ active, files, setFiles, doc, catalog, judge, status, jump, onEdited, calls }) =>
  active && Object.hasOwn(files.files, active) ? (
    <FilePane key={active} path={active} files={files} setFiles={setFiles} doc={doc} catalog={catalog} judge={judge} status={status} jump={jump} onEdited={onEdited} monaco plainLanguage calls={calls} />
  ) : (
    <p className="muted small lld-empty">Choose a file to start writing.</p>
  )
