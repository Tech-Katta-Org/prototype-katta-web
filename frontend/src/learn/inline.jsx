// inline: running text with `code` spans. WHY split on backticks and render plain React text: the content has no markup (no markdown
// library, by decision), so nothing from an article is ever injected as HTML.
export const inline = (t) =>
  typeof t === 'string' && t.includes('`')
    ? t.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))
    : t
