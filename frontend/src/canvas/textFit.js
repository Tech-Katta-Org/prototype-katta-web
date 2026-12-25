// textFit: splits a part's name into at most a few lines that fit its box, by an estimate of each letter's width, with an ellipsis where it still does not
// fit (2D canvas, FRONTEND.md 5). Why an estimate and not measuring: SVG text cannot be measured before it is drawn, and a measure on every render would make
// the canvas lay itself out twice; the estimate is on the wide side, so a name never runs past its box. Pure, so it is unit-tested.

// Letter widths in em for a proportional sans at weight 600 (Instrument Sans). Why classes and not a full table: within a class the widths differ by a few
// hundredths of an em, well inside the margin the box keeps.
const NARROW = new Set([...'iljtfrI.,:;\'!|()[] '])
const WIDE = new Set([...'mwMW@%'])
const widthOf = (ch) => (NARROW.has(ch) ? 0.32 : WIDE.has(ch) ? 0.88 : ch >= 'A' && ch <= 'Z' ? 0.7 : ch >= '0' && ch <= '9' ? 0.6 : 0.58)

// The estimated width of a text in em
export const textWidthEm = (text) => {
  let w = 0
  for (const ch of String(text)) w += widthOf(ch)
  return w
}

// The longest start of `text` that fits `maxEm` with an ellipsis after it. Why the trailing space is dropped: "FoodApp's …" reads as a gap, "FoodApp's…" does not
const clipTo = (text, maxEm) => {
  if (textWidthEm(text) <= maxEm) return text
  const room = maxEm - widthOf('…')
  let out = ''
  for (const ch of text) {
    if (textWidthEm(out + ch) > room) break
    out += ch
  }
  return `${out.trimEnd()}…`
}

// `text` as at most `maxLines` lines, each no wider than `maxEm`: words are kept whole where they fit, a word wider than a whole line is cut, and what is
// left over after the last line ends the last line with an ellipsis. An empty text is one empty line, so callers always draw something.
export const fitLines = (text, maxEm, maxLines = 2) => {
  const words = String(text ?? '').trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ['']
  const lines = []
  let cur = ''
  // true when the last line ended inside a word, so the leftover joins it with no space when the last line takes the rest
  let cut = false
  for (let i = 0; i < words.length; i++) {
    const w = words[i]
    const next = cur ? `${cur} ${w}` : w
    if (textWidthEm(next) <= maxEm) {
      cur = next
      continue
    }
    if (cur) {
      lines.push(cur)
      cur = ''
      cut = false
      i--
    } else {
      // one word wider than a line: cut it, and the rest of it starts the next line
      let part = ''
      for (const ch of w) {
        if (textWidthEm(part + ch) > maxEm) break
        part += ch
      }
      // at least one letter per line, so a box narrower than one letter still moves on through the word
      if (!part) part = [...w][0]
      lines.push(part)
      words[i] = w.slice(part.length)
      cut = true
      i--
    }
    if (lines.length === maxLines) {
      // out of lines: the last one takes the rest of the text and is cut with an ellipsis
      const rest = lines.pop() + (cut ? '' : ' ') + words.slice(i + 1).join(' ')
      lines.push(clipTo(rest, maxEm))
      return lines
    }
  }
  if (cur) lines.push(cur)
  return lines
}
