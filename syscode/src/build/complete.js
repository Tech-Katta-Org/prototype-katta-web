// Why: the steps and types are many, and a wrong word costs a run
import { TYPES } from './design.js'

const STEPS = ['read', 'read_many', 'save', 'change', 'delete', 'take', 'add', 'read_total', 'together', 'send', 'later', 'mail', 'sms', 'link', 'find', 'forget_copy', 'when', 'for_each', 'repeat', 'sum', 'days', 'numbers', 'make_code', 'make_list', 'call', 'answer', 'stop', 'fail']
const BESIDE = ['if_exists', 'if_not', 'if_fails']
const FIELDS = ['box', 'key', 'sort', 'fields', 'as', 'newest', 'only_if_new', 'only_if', 'field', 'by', 'body', 'value', 'is', 'is_not', 'do', 'else', 'limit', 'after', 'before', 'times', 'length', 'from', 'list']
const options = (words, type) => words.map((label) => ({ label, type }))

// CodeMirror's completion source; `boxes` gives the names in the design now
export const completer = (boxes) => (context) => {
  const line = context.state.doc.lineAt(context.pos)
  const before = line.text.slice(0, context.pos - line.from)
  const word = /[\w]*$/.exec(before)[0]
  if (!word && !context.explicit) return null
  const from = context.pos - word.length
  if (/type:\s*\w*$/.test(before)) return { from, options: options(Object.keys(TYPES), 'type') }
  if (/(box|starts|then|runs_on):\s*\w*$/.test(before) || /^\s+\w+:\s*\[[^\]]*$/.test(before)) return { from, options: options(boxes(), 'variable') }
  if (/(^|[[{,])\s*-\s*\w*$/.test(before)) return { from, options: options(STEPS, 'function') }
  if (/(^\s*|[{,]\s*)\w*$/.test(before)) return { from, options: options([...FIELDS, ...BESIDE], 'property') }
  return null
}
