// python-check: a small Python tokenizer that finds the mistakes a person should hear about while typing (an unclosed bracket,
// an unterminated string, a missing colon, bad indentation) and the SDK calls that name another part. It is NOT a Python parser:
// only the judge runs the code (FRONTEND.md 6.3 asks for live parse errors from "a small Python tokenizer"), so this stays small
// and errs towards saying nothing: a false red line on valid code would cost more trust than a missed one. No React and no
// globals, so every rule is a test.

const OPEN = { '(': ')', '[': ']', '{': '}' }
const CLOSERS = new Set([')', ']', '}'])
// a line that starts with one of these must hold a colon outside brackets (if x:, def f():, else:)
const BLOCK_KEYWORDS = new Set(['def', 'class', 'if', 'elif', 'else', 'for', 'while', 'try', 'except', 'finally', 'with'])
// the SDK functions whose first argument names another part (JUDGE.md 4)
const NAMING_CALLS = new Set(['call', 'db', 'cache', 'publish', 'external', 'on'])
const isNameStart = (c) => /[A-Za-z_]/.test(c) || c.charCodeAt(0) > 127
const isNameChar = (c) => /[A-Za-z0-9_]/.test(c) || c.charCodeAt(0) > 127

// Indent width the way Python counts it: a tab moves to the next multiple of 8
const indentWidth = (s) => {
  let w = 0
  for (const c of s) w = c === '\t' ? Math.floor(w / 8) * 8 + 8 : w + 1
  return w
}

// Reads the text once. Returns { tokens, errors, calls }:
//   tokens: { type: 'name' | 'string' | 'number' | 'op', value, line, col, end } (line is 1-based, col and end are offsets in the line)
//   errors: { line, col, end, message } one per problem found
//   calls:  the SDK calls with a plain-text first argument (see sdkCalls)
export const scan = (text) => {
  const tokens = []
  const errors = []
  const err = (line, col, end, message) => errors.push({ line, col, end: Math.max(end, col + 1), message })
  const brackets = []
  const indents = [0]
  let prev = null // the previous logical line: { line, indent, col, endsColon }
  let cur = null // the logical line being read
  let i = 0
  let line = 1
  let lineStart = 0
  const n = text.length

  // closes the logical line at a newline outside brackets: the checks that need the whole line
  const endLine = () => {
    if (!cur) return
    const first = cur.first
    if (first && BLOCK_KEYWORDS.has(first.value) && first.type === 'name' && !cur.colon) {
      const last = cur.last
      err(last.line, last.col, last.end, `Expected ":" at the end of this ${first.value} line.`)
      // the body that follows was meant as a block: judging its indent against a line with no colon would add a second, misleading error
      cur.depthZeroColonLast = true
      cur.last = { ...last, value: ':', type: 'op' }
    }
    prev = { line: cur.line, indent: cur.indent, col: cur.first ? cur.first.col : 0, endsColon: Boolean(cur.last && cur.last.value === ':' && cur.last.type === 'op' && cur.depthZeroColonLast) }
    cur = null
  }

  // the indentation rules, applied when the first token of a logical line is found
  const startLine = (indentText, indentCols) => {
    const indent = indentWidth(indentText)
    if (/\t/.test(indentText) && / /.test(indentText)) err(line, 0, indentCols, 'Tabs and spaces are mixed in this indent.')
    if (prev && prev.endsColon) {
      if (indent <= prev.indent) err(prev.line, prev.col, prev.col + 1, 'Expected an indented block after this line.')
    } else if (indent > indents[indents.length - 1]) {
      err(line, 0, indentCols, 'Unexpected indent.')
    }
    if (indent > indents[indents.length - 1]) indents.push(indent)
    else {
      while (indent < indents[indents.length - 1]) indents.pop()
      if (indents[indents.length - 1] !== indent) {
        err(line, 0, indentCols, 'This indent does not match any outer level.')
        indents.push(indent)
      }
    }
    cur = { line, indent, first: null, last: null, colon: false, depthZeroColonLast: false }
  }

  const push = (type, value, start, end) => {
    const tok = { type, value, line, col: start - lineStart, end: end - lineStart }
    tokens.push(tok)
    if (cur) {
      if (!cur.first) cur.first = tok
      cur.last = tok
      cur.depthZeroColonLast = type === 'op' && value === ':' && brackets.length === 0
      if (cur.depthZeroColonLast) cur.colon = true
    }
    return tok
  }

  while (i < n) {
    const c = text[i]
    if (c === '\r') {
      i += 1
      continue
    }
    if (c === '\n') {
      i += 1
      line += 1
      lineStart = i
      if (brackets.length === 0) endLine()
      continue
    }
    // a backslash before the newline continues the logical line
    if (c === '\\' && (text[i + 1] === '\n' || (text[i + 1] === '\r' && text[i + 2] === '\n'))) {
      i += text[i + 1] === '\r' ? 3 : 2
      line += 1
      lineStart = i
      continue
    }
    // the first thing on a new logical line: read its indent, unless it is a blank or comment-only line (those have no say)
    if (!cur && brackets.length === 0) {
      let j = i
      while (j < n && (text[j] === ' ' || text[j] === '\t')) j += 1
      const next = text[j]
      if (j >= n || next === '\n' || next === '\r' || next === '#') {
        i = j
        if (next === '#') while (i < n && text[i] !== '\n') i += 1
        continue
      }
      // a continuation backslash first thing on the line is rare; treat the line as starting here
      startLine(text.slice(i, j), j - i)
      i = j
      continue
    }
    if (c === ' ' || c === '\t') {
      i += 1
      continue
    }
    if (c === '#') {
      while (i < n && text[i] !== '\n') i += 1
      continue
    }
    // a string, with an optional prefix (r, b, u, f and two-letter mixes)
    let sp = i
    while (sp < n && sp - i < 2 && /[rRbBuUfF]/.test(text[sp])) sp += 1
    if ((text[sp] === '"' || text[sp] === "'") && (sp === i || /^[rRbBuUfF]{1,2}$/.test(text.slice(i, sp)))) {
      const prefix = text.slice(i, sp)
      const q = text[sp]
      const triple = text[sp + 1] === q && text[sp + 2] === q
      const startLineNo = line
      const startCol = i - lineStart
      let j = sp + (triple ? 3 : 1)
      let closed = false
      let hasEscape = false
      let inner = ''
      let k0 = j
      while (j < n) {
        const d = text[j]
        if (d === '\\') {
          hasEscape = true
          if (text[j + 1] === '\n') {
            line += 1
            lineStart = j + 2
          }
          j += 2
          continue
        }
        if (d === '\n') {
          if (!triple) break
          line += 1
          lineStart = j + 1
          j += 1
          continue
        }
        if (d === q && (!triple || (text[j + 1] === q && text[j + 2] === q))) {
          inner = text.slice(k0, j)
          j += triple ? 3 : 1
          closed = true
          break
        }
        j += 1
      }
      if (!closed) {
        err(startLineNo, startCol, triple ? startCol + 3 : startCol + (j - i), triple ? 'This triple-quoted string is never closed.' : 'This string is never closed.')
      }
      const tok = { type: 'string', value: text.slice(i, j), line: startLineNo, lastLine: line, col: startCol, end: triple ? startCol + (j - i) : j - lineStart, prefix, triple, inner: closed && !hasEscape && !/[fF]/.test(prefix) && !triple ? inner : null }
      tokens.push(tok)
      if (cur) {
        if (!cur.first) cur.first = tok
        cur.last = tok
        cur.depthZeroColonLast = false
      }
      i = j
      continue
    }
    if (isNameStart(c)) {
      let j = i + 1
      while (j < n && isNameChar(text[j])) j += 1
      push('name', text.slice(i, j), i, j)
      i = j
      continue
    }
    if (/[0-9]/.test(c)) {
      let j = i + 1
      while (j < n && /[0-9A-Za-z_.]/.test(text[j])) j += 1
      push('number', text.slice(i, j), i, j)
      i = j
      continue
    }
    if (OPEN[c]) {
      push('op', c, i, i + 1)
      brackets.push({ ch: c, line, col: i - lineStart })
      i += 1
      continue
    }
    if (CLOSERS.has(c)) {
      push('op', c, i, i + 1)
      const top = brackets.pop()
      if (!top) err(line, i - lineStart, i - lineStart + 1, `Unmatched "${c}".`)
      else if (OPEN[top.ch] !== c) err(line, i - lineStart, i - lineStart + 1, `"${c}" does not match "${top.ch}" on line ${top.line}.`)
      i += 1
      continue
    }
    push('op', c, i, i + 1)
    i += 1
  }
  endLine()
  if (prev && prev.endsColon) err(prev.line, prev.col, prev.col + 1, 'Expected an indented block after this line.')
  // brackets still open at the end: the error is where the bracket was opened, which is where the person must look
  for (const b of brackets) err(b.line, b.col, b.col + 1, `"${b.ch}" is never closed.`)
  return { tokens, errors, calls: sdkCalls(tokens) }
}

// The SDK calls whose first argument is a plain string: call("orders", ...), db("orders_db"), cache("c"), publish("t", ...),
// external("push") and the decorator @on("topic"). Only those with a literal name can be checked against the canvas; a name held
// in a variable is left alone. A method (x.call(...)) is not the SDK's call.
export const sdkCalls = (tokens) => {
  const out = []
  for (let i = 0; i < tokens.length; i += 1) {
    const t = tokens[i]
    if (t.type !== 'name' || !NAMING_CALLS.has(t.value)) continue
    const before = tokens[i - 1]
    if (before && before.value === '.' && before.type === 'op') continue
    const open = tokens[i + 1]
    const arg = tokens[i + 2]
    const after = tokens[i + 3]
    if (!open || open.value !== '(' || open.type !== 'op' || !arg || arg.type !== 'string' || arg.inner === null) continue
    if (!after || after.type !== 'op' || (after.value !== ',' && after.value !== ')')) continue
    const isDecorator = Boolean(before && before.type === 'op' && before.value === '@')
    // `on` means something only as a decorator; a bare on("x") is not the SDK's subscription
    if (t.value === 'on' && !isDecorator) continue
    if (t.value !== 'on' && isDecorator) continue
    out.push({ op: t.value, name: arg.inner, line: arg.line, col: arg.col, end: arg.end })
  }
  return out
}

// The top-level functions a file defines (def or async def at column 0), for the contract table and for completion
export const definedFunctions = (text) => {
  const out = []
  const re = /^(?:async[ \t]+)?def[ \t]+([A-Za-z_][A-Za-z0-9_]*)[ \t]*\(/gm
  let m
  while ((m = re.exec(text))) out.push(m[1])
  return out
}

// Whitespace-only formatting (the Format button): tabs at the start of a line become 4 spaces, trailing spaces go, and the file
// ends with one newline. It never moves a token or changes a line break, so it cannot change what the code means; a tab inside
// a line is left alone, and so are the lines of a string that spans several (a docstring's spaces are part of its text).
export const formatWhitespace = (text) => {
  const lines = text.replace(/\r\n/g, '\n').split('\n')
  // 0-based indexes of lines that belong to a multi-line string
  const inString = new Set()
  for (const t of scan(text).tokens) if (t.type === 'string' && t.lastLine > t.line) for (let l = t.line; l <= t.lastLine; l += 1) inString.add(l - 1)
  const out = lines.map((l, idx) => {
    if (inString.has(idx)) return l
    const indent = l.match(/^[ \t]*/)[0]
    return indent.replace(/\t/g, '    ') + l.slice(indent.length).replace(/[ \t]+$/, '')
  })
  while (out.length > 1 && out[out.length - 1] === '') out.pop()
  return out.join('\n') + '\n'
}
