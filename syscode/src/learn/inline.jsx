// Why split on backticks and not read markdown: the articles mark only `code`, and plain React text cannot inject HTML
export const inline = (text) => (typeof text === 'string' && text.includes('`') ? text.split(/`([^`]+)`/).map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part)) : text)
