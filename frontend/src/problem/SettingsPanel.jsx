// SettingsPanel: the page's settings (FRONTEND.md 8): theme, editor font size, editor keys, the timer, 3D quality and the shortcut list. Each control writes at once (there is
// no Save button to forget), and the values live in tk-settings (settings.js), except the theme, which keeps tk-theme because index.html reads it before first paint.
// Not to be confused with Settings.jsx, which edits one arrow or group on the canvas.
import { FONT_SIZES, QUALITIES } from '../settings.js'
import { PREFS } from '../theme.js'
import { useTheme } from '../shell/useTheme.js'
import { Modal } from './Modal.jsx'
import { SHORTCUTS } from './shortcuts.js'
import { CANVAS_KEYS } from './canvasKeys.js'
import { useSettings } from './useSettings.js'

const QUALITY_LABEL = { auto: 'Automatic', full: 'Full', light: 'Light', lighter: 'Lighter (no shadows)', lowest: 'Lowest (30 frames a second)' }
const THEME_LABEL = { dark: 'Dark', light: 'Light', system: 'Follow the system' }

export const SettingsPanel = ({ onClose }) => {
  const { settings, update } = useSettings()
  const { pref, setPref } = useTheme()
  return (
    <Modal title="Settings" onClose={onClose}>
      <div className="settings-grid">
        <label className="field">
          Theme
          <select data-autofocus value={pref} onChange={(e) => setPref(e.target.value)}>
            {PREFS.map((p) => <option key={p} value={p}>{THEME_LABEL[p]}</option>)}
          </select>
        </label>
        <label className="field">
          Editor font size
          <select value={settings.fontSize} onChange={(e) => update({ fontSize: Number(e.target.value) })}>
            {FONT_SIZES.map((n) => <option key={n} value={n}>{n} px</option>)}
          </select>
        </label>
        <label className="field">
          Editor keys
          <select value={settings.keys} onChange={(e) => update({ keys: e.target.value })}>
            <option value="default">Default</option>
            <option value="vim">Vim</option>
          </select>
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
