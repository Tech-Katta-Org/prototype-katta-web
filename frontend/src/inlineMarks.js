// inlineMarks: the three inline marks the content uses (**bold**, *em*, `code`) read into a list of pieces, so React draws them as elements and the text is
// never treated as HTML (no innerHTML anywhere). Why our own small reader and not a markdown library: the content is plain text by decision (Blocks.jsx),
// and these three marks are all it holds (checked across every problem file); anything else stays as the reader typed it. Pure, so it is unit-tested.

// One pass finds the next mark: `code` first (its inside is never read for other marks), then **bold**, then *em*. Why the guards on em: a lone star
// ("2 * 3", "5*") is arithmetic, so em needs a letter right inside both stars and no word character right outside them.
const MARK = /`([^`]+)`|\*\*(?=\S)([^*]+?)(?<=\S)\*\*|(?<![*\w])\*(?=[^\s*])([^*]+?)(?<=[^\s*])\*(?![*\w])/g

// The pieces of `text`: strings, and { t: 'code' | 'b' | 'em', c } where c is the inside (pieces again for bold and em, a string for code).
// A non-string is returned as one piece unchanged, so a renderer can pass any field through.
export const inlineMarks = (text) => {
  if (typeof text !== 'string') return [text]
  const out = []
  let last = 0
  for (const m of text.matchAll(MARK)) {
    if (m.index > last) out.push(text.slice(last, m.index))
    if (m[1] !== undefined) out.push({ t: 'code', c: m[1] })
    else if (m[2] !== undefined) out.push({ t: 'b', c: inlineMarks(m[2]) })
    else out.push({ t: 'em', c: inlineMarks(m[3]) })
    last = m.index + m[0].length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}
