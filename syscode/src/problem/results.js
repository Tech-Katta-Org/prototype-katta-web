// Why this file: what the result screen reads out of a result, kept pure so it is tested in Node
import { account } from '../account.js'
import { PATH } from '../plan/plan.js'

// Why in one place: HLD's Verdict and LLD's results must say the same, and never claim hidden tests that did not run
// Why `signIn`: with accounts switched off nobody can sign in, so the hint would lead nowhere
export const passedText = (hiddenTests, signIn = Boolean(account)) => (hiddenTests ? 'Passed all tests.' : `Passed all visible tests.${signIn ? ' Hidden tests come with sign-in.' : ''}`)

// Why said at all: a zone loss that passes on a drawing without zones looks like a free pass. The judge counts such a part as spread over all zones
// Why by title too: each problem has its own row such as "A created link survives the loss of a zone", and a result carries no kind to tell it by
export const zoneNote = (test, sent) =>
  (test.id === 'H-G13' || /loss of a zone$/.test(test.title ?? '')) && test.status === 'pass' && JSON.parse(sent).parts.every((part) => !part.zone) ? 'No zones drawn: every part counts as spread over all zones.' : ''

// Why renamed: the stage is called "Headroom" too, and two rows of one name read as one check shown twice
const NAMES = { 'H-G09': 'Room to grow' }
export const titleOf = (test) => NAMES[test.id] ?? test.title

// The two words-only rules of the HLD result: the judge's results stay as they are.
// Why: below 1 the judge's figure rounds to "0 ×", which reads as nonsense; the fact is that the peak is already too much
export const headroomWords = (result, text) => {
  const test = result.tests.find((t) => t.id === 'H-G09')
  const d = test?.details?.data
  const words = text && d.breakingMultiplier < 1 ? `The design cannot carry the peak; the problem asks for ${d.required} × the peak.` : text
  if (test?.status !== 'fail') return words
  // Why also from the summary: a Submit's answer has no numbers, only the judge's sentence, which names the part (its id is put into words by `say`)
  const part = d?.part ?? /first part to break is ([\w-]+)/i.exec(test.summary ?? '')?.[1]
  if (!part) return words
  const asked = d?.required ?? 2
  // Why a division: the load on every part grows with the peak, so a part full at N x the peak is asked/N busy at `asked` x
  const share = d?.breakingMultiplier ? `about ${Math.round((100 * asked) / d.breakingMultiplier).toLocaleString('en-US')} %` : 'over 100 %'
  return [words, `${part} fills first: ${share} busy at ${asked} × the peak.`].filter(Boolean).join(' ')
}

// Why: a part's card shows a Serves list only when there are two or more servers to choose between, so with fewer the words must not send the reader to it
export const servesWords = (text, sent) =>
  typeof text !== 'string' || JSON.parse(sent).parts.filter((p) => p.serves).length > 1
    ? text
    : text.replace('no server lists it in its Serves list', 'no server that its caller reaches answers it').replace(/does not list (.+?) in its Serves list/, 'does not answer $1')

// Why a third word: "not run" over a stage with a passed test says two things at once
export const stageShown = (state, tests) => (state === 'none' && tests.some((t) => t.status === 'pass') ? 'partly' : state)

// Why from the result only: "Show on canvas" points where the judge pointed and nowhere else. Submit's bands drop most of this, and then there is less to show.
export function partsOf(test, result) {
  const data = test.details?.data ?? {}
  const found = [
    ...result.designErrors.filter((e) => e.rule === test.id).map((e) => e.part),
    ...(data.findings ?? []).map((f) => f.part),
    data.part,
    data.target,
    // a weak "part" may be a list of parts in one text
    ...(data.weak ?? []).flatMap((w) => w.part?.split(', ')),
    // only the steady load tests carry their own table of parts
    ...(Array.isArray(data.parts) ? data.parts.filter((p) => p.over).map((p) => p.id) : []),
  ]
  // Why the peak as a fallback: a banded load failure still says which parts are over
  if (!found.some(Boolean) && test.stage === 'load') found.push(...result.parts.filter((p) => p.over).map((p) => p.id))
  return [...new Set(found.filter(Boolean))]
}

// the next unsolved one of the study plan, else the next unsolved by number; null when all are done
export function nextProblem(problem, problems, hldPassed) {
  const open = (p) => p && p.slug !== problem.slug && !(p.slug in hldPassed)
  const byNumber = new Map(problems.map((p) => [p.number, p]))
  const at = PATH.indexOf(problem.number)
  if (at >= 0) {
    const planned = [...PATH.slice(at + 1), ...PATH.slice(0, at)].map((n) => byNumber.get(n)).find(open)
    if (planned) return { problem: planned, from: 'plan' }
  }
  const list = [...problems.filter((p) => p.number > problem.number), ...problems.filter((p) => p.number < problem.number)].find(open)
  return list ? { problem: list, from: 'list' } : null
}
