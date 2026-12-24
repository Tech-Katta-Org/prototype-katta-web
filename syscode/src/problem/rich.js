// Why a parser and not innerHTML: the content marks code and stress, and no text may ever become markup

// code first, so marks inside it stay as written; `*word*` needs no space inside, so "2 * 3 * 4" stays text
const MARKS = /`([^`]+)`|\*\*([\s\S]+?)\*\*|\*(?![\s*])([^*]*[^\s*])\*/g

// Why pure: the pieces are tested without a browser; bold and italic may hold code
export function parseRich(text) {
  const source = String(text ?? '')
  const out = []
  let last = 0
  for (const match of source.matchAll(MARKS)) {
    const [whole, code, bold, em] = match
    if (match.index > last) out.push(source.slice(last, match.index))
    out.push(code !== undefined ? { t: 'code', x: code } : { t: bold !== undefined ? 'strong' : 'em', x: parseRich(bold ?? em) })
    last = match.index + whole.length
  }
  if (last < source.length) out.push(source.slice(last))
  return out
}
