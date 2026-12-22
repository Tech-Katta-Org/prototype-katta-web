// SettingsStrip: the locked lines above a part's file: what the reader chose for it in the design (header.js). Read only and not part of the file, so line
// numbers in errors match the editor.
export const SettingsStrip = ({ header, mark, stem, open, onToggle, onShow }) => (
  <details className="lld2-settings" open={open} data-testid="lld-settings">
    {/* why onClick and not onToggle: React sets `open`, and the browser's own toggle would fight it */}
    <summary onClick={(e) => { e.preventDefault(); onToggle() }}>
      <span className="lld2-settings-word">From your design</span> <span className="muted">{header.summary}</span>
    </summary>
    <div className="lld2-settings-body" aria-label={`Settings of ${stem} from your design`}>
      {/* one block of comment lines, this part's own settings first, so it reads like the top of the file */}
      {header.judged.length + header.other.length + header.wired.length > 0 && <pre>{[...header.judged, ...header.other, ...header.wired].map((l) => `${mark} ${l}`).join('\n')}</pre>}
      <p className="small muted">
        Read only. {header.judged.length > 0 && 'Change it in the design; a new size, zone or Serves list needs a new Submit for HLD. '}
        <button type="button" className="link" onClick={onShow}>Show {stem} in the design</button>
      </p>
    </div>
  </details>
)
