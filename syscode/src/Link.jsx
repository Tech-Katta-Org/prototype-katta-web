import { href, isPlainClick, navigate } from './router.js'

// Why: links are real <a href> (copy, new tab, screen readers) and only a plain left click stays inside the app
export function Link({ to, onClick, ...rest }) {
  const url = href(to)
  const click = (event) => {
    onClick?.(event)
    if (!isPlainClick(event)) return
    event.preventDefault()
    navigate(url)
  }
  return <a {...rest} href={url} onClick={click} />
}
