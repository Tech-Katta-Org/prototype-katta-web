// ThemeButton: one button that flips dark / light. Shown in the header and in the problem page's own top bar, so the choice is
// one click wherever the reader is. The icon shows the theme that is on, and the label says what the click will do.
import { Icon } from './icons.jsx'
import { useTheme } from './useTheme.js'

export const ThemeButton = () => {
  const { theme, toggle } = useTheme()
  const other = theme === 'dark' ? 'light' : 'dark'
  return (
    <button type="button" className="icon-btn theme-btn" onClick={toggle} aria-label={`Theme: ${theme}. Switch to ${other}`} title={`Switch to ${other} theme`}>
      <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={18} />
    </button>
  )
}
