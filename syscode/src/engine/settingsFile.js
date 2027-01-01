// Why this file: a part without code has a file too, with its settings as text. The card on the drawing shows the same settings, so each is made from the other.
// Pure, so it is tested in Node
import { LineCounter, isMap, parseDocument } from 'yaml'
import { wordsOf } from './words.js'

// Why yes and no: '' and true are the card's own way to say it
const shown = (value) => (value === '' ? 'no' : value === true ? 'yes' : value)
const allowed = ({ kind, options, min, max }, queues) =>
  kind === 'whole' ? `${min} to ${max.toLocaleString('en-US')}` : kind === 'part' ? ['no', ...queues].join(', ') : options.map(([value, words]) => (String(shown(value)) === String(words).toLowerCase() ? shown(value) : `${shown(value)}: ${words}`)).join('; ')

// the names a setting may take when it points at another part, such as the second queue
const namesFor = (setting, id, others) => (setting.kind === 'part' ? others.filter((one) => one.id !== id && one.block === setting.block) : [])

// Why said first and short: a beginner typed a function's code into the settings of a store
export const NOT_CODE = '# Only settings here. Code goes in the .py file of a function or a server.'

// `others` are the drawing's parts: [{ id, name, block }]. Why the values first and every word about them after: they stood below a
// long block of comments, and readers did not find them
export function settingsText({ id, part, name, title, given = {}, others = [] }) {
  const words = wordsOf(part.type, given)
  const values = []
  const about = []
  for (const setting of part.settings) {
    const targets = namesFor(setting, id, others)
    const value = given[setting.key] ?? setting.value
    const told = setting.kind === 'part' ? (targets.find((one) => one.id === value)?.name ?? 'no') : value === null ? '' : shown(value)
    values.push(`${setting.key}: ${told}`.trimEnd())
    about.push(`#   ${setting.key}: ${setting.label} (${allowed(setting, targets.map((one) => one.name))})${setting.hint ? `. ${setting.hint}` : ''}`)
  }
  const lines = [NOT_CODE, '', ...(values.length ? values : ['# There is nothing to set here.']), '', `# ${name}: ${title}`]
  if (about.length) lines.push('# What can be set:', ...about)
  if (words.length) lines.push('# In your code:', ...words.map(([, text, said]) => `#   ${name}.${text}${said ? `: ${said}` : ''}`))
  return `${lines.join('\n')}\n`
}

function valueOf(setting, value, targets) {
  if (value === null || value === undefined) return { value: null }
  if (setting.kind === 'whole') return Number.isInteger(value) && value >= setting.min && value <= setting.max ? { value } : { wrong: true }
  const no = value === false || /^(no|none)$/i.test(value)
  if (setting.kind === 'part') {
    const found = targets.find((one) => one.name === value)
    return no ? { value: '' } : found ? { value: found.id } : { wrong: true }
  }
  const option = setting.options.find(([one]) => one === value || (one === '' && no) || (one === true && /^yes$/i.test(value)))
  return option ? { value: option[0] } : { wrong: true }
}

// { settings, problems: [{ line, words }] }; what is wrong keeps its default until it is put right
export function readSettings({ id, part, text, others = [] }) {
  const lines = new LineCounter()
  const doc = parseDocument(text, { version: '1.2', lineCounter: lines })
  const lineOf = (node) => (node?.range ? lines.linePos(node.range[0]).line : 1)
  if (doc.errors.length) return { settings: {}, problems: [{ line: doc.errors[0].linePos?.[0]?.line ?? 1, words: String(doc.errors[0].message).split(' at line')[0] }] }
  if (!doc.contents || (!isMap(doc.contents) && doc.contents.value === null)) return { settings: {}, problems: [] }
  if (!isMap(doc.contents)) return { settings: {}, problems: [{ line: lineOf(doc.contents), words: 'Write one setting on each line, such as "copies: 2".' }] }
  const settings = {}
  const problems = []
  for (const { key, value } of doc.contents.items) {
    const setting = part.settings.find((one) => one.key === String(key.value ?? key))
    if (!setting) {
      problems.push({ line: lineOf(key), words: part.settings.length ? `There is no setting "${key.value ?? key}". This part has: ${part.settings.map((one) => one.key).join(', ')}.` : 'This part has nothing to set.' })
      continue
    }
    const targets = namesFor(setting, id, others)
    const got = valueOf(setting, value?.toJSON?.() ?? null, targets)
    if (got.wrong) problems.push({ line: lineOf(key), words: `"${setting.key}" can be ${allowed(setting, targets.map((one) => one.name))}.` })
    else if (got.value !== null) settings[setting.key] = got.value
  }
  return { settings, problems }
}
