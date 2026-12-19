// SettingsPanel: the page's settings (FRONTEND.md 8): editor font size, editor keys, the timer, 3D quality, "Code each part" and the shortcut list. Each control writes at once (there is
// no Save button to forget), and the values live in tk-settings (settings.js). The theme is not here: the top bar's switch is the site's one theme control
// (owner, 2026-12-19: "there should be one switch to theme colours").
// Not to be confused with Settings.jsx, which edits one arrow or group on the canvas.
import { FONT_SIZES, QUALITIES } from '../settings.js'
import { Modal } from './Modal.jsx'
import { SHORTCUTS } from './shortcuts.js'
import { CANVAS_KEYS } from './canvasKeys.js'
import { useSettings } from './useSettings.js'

const QUALITY_LABEL = { auto: 'Automatic', full: 'Full', light: 'Light', lighter: 'Lighter (no shadows)', lowest: 'Lowest (30 frames a second)' }

export const SettingsPanel = ({ onClose }) => {
  const { settings, update } = useSettings()
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="settings-grid">
        <label className="field">
          Editor font size
          {/* why data-autofocus moved here: it was on the theme select, and the dialog focuses the first real control when it opens */}
          <select data-autofocus value={settings.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })}>
            {FONT_SIZES.map((n) => <option key={n} value={n}>{n} px</option>)}
          </select>
        </label>
        <label className="field">
          Editor keys
          <select value={settings.keys} onChange={(e) => update({ keys: e.target.value })}>
            <option value="default">Default</option>
            <option value="vim">Vim</option>
          </select>
          <span className="muted small">Vim uses the basic editor on laptops too.</span>
        </label>
        <label className="field">
          3D quality
          <select value={settings.quality} onChange={(e) => update({ quality: e.target.value })}>
            {QUALITIES.map((q) => <option key={q} value={q}>{QUALITY_LABEL[q]}</option>)}
          </select>
          <span className="muted small">Automatic lowers itself on a device that cannot hold about 45 frames a second.</span>
        </label>
        <label className="field inline">
          <input type="checkbox" checked={settings.timer} onChange={(e) => update({ timer: e.target.checked })} />
          Show a timer in the top bar
        </label>
        {/* K3: the page is design-first; this brings back the per-part code to-dos for a reader who wants to write the code too */}
        <label className="field inline">
          <input type="checkbox" checked={settings.code} onChange={(e) => update({ code: e.target.checked })} />
          Code each part
        </label>
        <span className="muted small">Off: the judge checks your design alone. On: parts without code get a "Code left" tag and results list them.</span>
        {/* D2, D3: on, a part dropped on an arrow goes in its middle and a part dropped elsewhere is wired to its neighbour; off, every arrow is the reader's */}
        <label className="field inline">
          <input type="checkbox" checked={settings.wire} onChange={(e) => update({ wire: e.target.checked })} />
          Connect new parts for me
        </label>
        <span className="muted small">On: a part dropped on an arrow goes in the middle of it, and one dropped elsewhere is connected to the part it belongs next to.</span>
      </div>
      <h4>Keyboard shortcuts</h4>
      <dl className="shortcut-list">
        {[...SHORTCUTS, ...CANVAS_KEYS].map((s) => (
          <div key={s.label}>
            <dt>{s.label}</dt>
            <dd><kbd>{s.keys}</kbd></dd>
          </div>
        ))}
      </dl>
    </Modal>
  )
}
