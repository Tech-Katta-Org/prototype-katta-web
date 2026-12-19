// ThemeButton: the site's one theme switch (owner, 2026-12-19: "there should be one switch to theme colours"). Before, a lone moon
// icon sat next to the Settings gear, which was drawn like a sun, so the top bar read as two theme buttons, and Settings had a
// third theme control. Now it is a sliding switch with the sun on one end and the moon on the other, the same control in the
// header and in the problem page's top bar, and nowhere else. Every copy writes tk-theme through useTheme, so they always agree.
import { Icon } from './icons.jsx'
import { useTheme } from './useTheme.js'

export const ThemeButton = () => {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    // why role="switch": a screen reader then says "Dark theme, switch, on/off", which is exactly what the control is.
    // why the class keeps theme-btn: tools/og/shot.js hides .theme-btn when it photographs the page for link previews.
    <button type="button" role="switch" aria-checked={dark} className="theme-switch theme-btn" onClick={toggle} aria-label="Dark theme" title={dark ? 'Switch to the light theme' : 'Switch to the dark theme'}>
      {/* why both icons always show: the reader sees which way the switch goes before pressing it; the knob sits on the one that is on */}
      <span className="theme-switch-icon sun" aria-hidden="true"><Icon name="sun" size={14} /></span>
      <span className="theme-switch-icon moon" aria-hidden="true"><Icon name="moon" size={14} /></span>
      <span className="theme-switch-knob" aria-hidden="true" />
    </button>
  )
}
