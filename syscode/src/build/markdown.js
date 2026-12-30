// Why a small reader of our own: the statements and the guide use only headings, paragraphs, lists, tables and code, and no text may become markup

const cells = (line) => {
  // a bar inside `code` or written \| belongs to the cell
  const out = ['']
  let code = false
  for (const [i, c] of [...line.trim().replace(/^\||\|$/g, '')].entries()) {
    if (c === '`') code = !code
    if (c === '|' && !code && line[i] !== '\\') out.push('')
    else out[out.length - 1] += c
  }
  return out.map((c) => c.trim())
}

const ITEM = /^(\s*)([-*]|\d+\.) +(.*)$/
const FENCE = /^```/
const starts = (line) => !line.trim() || /^#{1,6} /.test(line) || ITEM.test(line) || FENCE.test(line) || line.startsWith('|') || line.startsWith('    ')

// text -> blocks: { t: 'h', level, x } | { t: 'p', x } | { t: 'ul' | 'ol', items } | { t: 'code', x } | { t: 'table', head, rows }
export function parseMarkdown(text) {
  const lines = text.split('\n')
  const blocks = []
  let i = 0
  // the lines that go on with the text before them
  const rest = (first) => {
    let words = first
    while (i < lines.length && !starts(lines[i])) words += ` ${lines[i++].trim()}`
    return words
  }
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) i += 1
    else if (FENCE.test(line)) {
      const from = ++i
      while (i < lines.length && !FENCE.test(lines[i])) i += 1
      blocks.push({ t: 'code', x: lines.slice(from, i++).join('\n') })
    } else if (/^#{1,6} /.test(line)) {
      const [, marks, words] = /^(#+) (.*)$/.exec(line)
      blocks.push({ t: 'h', level: marks.length, x: words })
      i += 1
    } else if (line.startsWith('|')) {
      const rows = []
      while (i < lines.length && lines[i].startsWith('|')) rows.push(cells(lines[i++]))
      blocks.push({ t: 'table', head: rows[0], rows: rows.slice(2) })
    } else if (ITEM.test(line)) {
      const t = /^\s*\d/.test(line) ? 'ol' : 'ul'
      const items = []
      while (i < lines.length && ITEM.test(lines[i])) {
        const words = ITEM.exec(lines[i++])[3]
        // a wrapped item is indented by two or three, which is no code block here
        let whole = words
        while (i < lines.length && /^ {2,}\S/.test(lines[i]) && !ITEM.test(lines[i])) whole += ` ${lines[i++].trim()}`
        items.push(rest(whole))
      }
      blocks.push({ t, items })
    } else if (line.startsWith('    ')) {
      const from = i
      while (i < lines.length && lines[i].startsWith('    ')) i += 1
      blocks.push({ t: 'code', x: lines.slice(from, i).map((l) => l.slice(4)).join('\n') })
    } else {
      i += 1
      blocks.push({ t: 'p', x: rest(line.trim()) })
    }
  }
  return blocks
}
