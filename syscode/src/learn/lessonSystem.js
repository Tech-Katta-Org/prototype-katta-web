// Why this file: the judge reads a problem's public texts, so a lesson's little system is written as those; pure, so Node tests it with the real judge
import { toDesign } from '@renovate/judge2/hld/design.js'
import { whyOf } from '@renovate/judge2/hld/view.js'
import { catalog } from '../canvas/catalog.js'
import { describer } from '../canvas/describe.js'
import { partsOf } from '../problem/results.js'

// Why these: the one request of the food delivery app that every lesson so far is about
const CALLERS = [{ id: 'phone', name: 'Phone', description: 'Opens menus.' }]
const KEY = 'GET /menus/{id}'
export const ENDPOINTS = [{ key: KEY, title: 'Open a menu', calledById: ['phone'] }]
// Why roomy: a lesson limits sizes by its own rules, and a cap must never be what a reader runs into first
const CAPS = { copies: 20, replicas: 5, nodes: 8, shards: 8 }
// Why this target: a lesson about something other than speed must not fail on speed
const TARGET_MS = 1000
// Why these five are never skipped: a drawing the judge cannot read has no load to speak of
const SHAPE_RULES = 5
// the judge refuses an id it does not have, so this is its count; test/lessons.test.mjs fails when a test is added
const GENERIC_TESTS = 17
// Why every other one is skipped by name: a lesson must fail only on what it asks for
const GENERIC = Array.from({ length: GENERIC_TESTS }, (_, i) => `H-G${String(i + 1).padStart(2, '0')}`).slice(SHAPE_RULES)

// `tests` are the generic load tests this run keeps
export function lessonSystem({ peak = 40, target = TARGET_MS, tests = [] }) {
  const problem = {
    version: 1,
    slug: 'lesson',
    title: 'Lesson',
    difficulty: 'easy',
    story: 'Lesson',
    callers: CALLERS,
    endpoints: [
      {
        title: 'Open a menu',
        method: 'GET',
        path: '/menus/{id}',
        called_by: ['phone'],
        traffic_share: 1,
        target: { p99_ms: target },
        request: { path_params: { id: { type: 'string' } } },
        response: { status: 200, body: { type: 'object', fields: { id: { type: 'string' } } } },
        errors: [{ status: 404, code: 'not_found', when: 'no such menu' }],
        examples: [{ name: 'a', request: { path: { id: 'a' } }, response: { status: 200, body: { id: 'a' } } }],
        safe_to_retry: true,
        work_per_request: ['Read one menu.'],
      },
    ],
    traffic: { peak_rps: peak },
    data: { horizon_days: 365, entities: [{ name: 'menu', record_bytes: 4000, initial_records: 100000, growth_per_day: 100 }] },
    key_skew: { top_fraction: 1, top_share: 1 },
    targets: { max_error_rate: 0.01, recover_within_s: 30 },
    caps: CAPS,
    rules: ['A menu is read from the database.'],
  }
  const hld = {
    tests_version: 1,
    costs: { [KEY]: [{ role: 'server', op: 'handle', count: 1 }, { role: 'db', op: 'read', count: 1, bytes: 4000 }] },
    generic: Object.fromEntries(GENERIC.filter((id) => !tests.includes(id)).map((id) => [id, { skip: true, why: 'Not part of this lesson.' }])),
  }
  // JSON is valid YAML
  return { problemYaml: JSON.stringify(problem), hldYaml: JSON.stringify(hld), visibleTestsYaml: '[]' }
}

// what the canvas's part card needs of a problem; `unitRates` adds the line "One instance: about 200 requests a second"
export const description = (unitRates) => ({ callers: CALLERS, endpoints: ENDPOINTS, caps: CAPS, unitRates })
export const WORDS = { catalog, callers: CALLERS, endpoints: ENDPOINTS }

// Why the judge gets made-up ids: its sentences name a part by its id, and an id such as "a" cannot be told from the word. "part3" can be, and is then put back
export const aliasOf = (doc, id) => `part${doc.nodes.findIndex((node) => node.id === id)}`
const nodeOf = (doc, alias) => doc.nodes[Number(alias.slice(4))]

export function designOf(doc) {
  const { parts, arrows } = toDesign(doc, catalog, { endpoints: ENDPOINTS })
  const alias = (id) => aliasOf(doc, id)
  return { parts: parts.map((part) => ({ ...part, id: alias(part.id) })), arrows: arrows.map(({ from, to }) => ({ from: alias(from), to: alias(to) })) }
}

// the judge's sentence with each part called what the drawing calls it
function named(doc, text) {
  const describe = describer(doc, WORDS)
  return text.replace(/\bpart(\d+)\b/g, (alias) => (nodeOf(doc, alias) ? describe(nodeOf(doc, alias)).title : alias))
}

const sizeOf = (node, prop) => node.props?.[prop] ?? catalog.propsOf(node.component).find((def) => def.key === prop)?.default

// Why the block: the card can swap a server for a cloud's own one, and it is still a server for the lesson
const kindIs = (node, component) => Boolean(node) && catalog.blockOf(node.component) === component

// Why checked on the drawing and not by the judge: "no bigger than needed" and "one address" are the lesson's aims, not a test of the system
const RULES = {
  'at-most': (rule, doc) => doc.nodes.every((node) => !kindIs(node, rule.component) || sizeOf(node, rule.prop) <= rule.value),
  'calls-only': (rule, doc) => doc.edges.filter((edge) => edge.from === rule.part).every((edge) => kindIs(doc.nodes.find((node) => node.id === edge.to), rule.component)),
}
export const brokenRule = (rules = [], doc) => rules.find((rule) => !RULES[rule.rule](rule, doc))

// What the reader is told: passed, or the judge's own sentences with the parts they name, or the lesson's rule
export function reading(task, doc, result) {
  const judged = result.verdict === 'design_accepted'
  const rule = brokenRule(task.rules, doc)
  const failed = result.tests.filter((test) => test.status === 'fail')
  const texts = failed.flatMap((test) => {
    const errors = result.designErrors.filter((error) => error.rule === test.id)
    return errors.length ? errors.map((error) => error.message) : [whyOf(test)]
  })
  // Why also beside a failure: "take the other arrows away" helps a reader who has added the right part but kept the old arrow
  const hint = rule && (judged || (rule.rule === 'calls-only' && doc.nodes.some((node) => kindIs(node, rule.component))))
  return {
    passed: judged && !rule,
    sentences: [...new Set([...texts.filter(Boolean).map((text) => named(doc, text)), ...(hint ? [rule.say] : [])])],
    parts: [...new Set(failed.flatMap((test) => partsOf(test, result)).map((alias) => nodeOf(doc, alias)?.id ?? alias))],
  }
}

// Why turned on a phone: the board is taller than wide there, and only a drawing that reads from top to bottom is big enough for its names.
// Positions are never judged, so the lesson's drawings stay the same system
export const turned = (doc) => ({ ...doc, nodes: doc.nodes.map((node) => ({ ...node, pos: [Math.round(node.pos[2] * 1.3), 0, Math.round(node.pos[0] * 0.85)] })) })
