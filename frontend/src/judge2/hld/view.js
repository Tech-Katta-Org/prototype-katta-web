// view: the small rules behind the HLD result screen (HldResult.jsx), kept pure so they are unit-tested. They read an HldResult (backend/judge2/hld/verdict/result.js
// for Run, submit/band.js for Submit) and turn it into the words and marks the screen draws. Nothing here knows the old judge's result format.

// The stages in the judge's order (21 section 6.1) with the words the reader sees. Why a table here: the result carries stage ids, and a wording change is one line.
export const STAGES = Object.freeze([
  ['shape', 'Shape'],
  ['load', 'Load'],
  ['rush', 'Rush hour'],
  ['headroom', 'Headroom'],
  ['one_down', 'One part down'],
  ['zone_down', 'One zone down'],
  ['chaos', 'Chaos'],
])

// Why a tone per verdict: the page's result styles colour the verdict by tone (green accepted, red broken, amber a design that works but does not scale or survive)
const TONES = Object.freeze({ design_accepted: 'ok', design_error: 'bad', doesnt_scale: 'warn', not_fault_tolerant: 'warn' })
export const toneOf = (result) => TONES[result && result.verdict] || 'neutral'

// Each stage's own test of the generic list (backend/judge2/hld/tests/generic.yaml): the one the stage is named for. Rush hour's and the lost zone's are hidden.
const MAIN_TEST = Object.freeze({ load: 'H-G06', rush: 'H-G08', headroom: 'H-G09', one_down: 'H-G12', zone_down: 'H-G13', chaos: 'H-G14' })
const HIDDEN_STAGES = Object.freeze(['rush', 'zone_down'])

// Per stage: 'fail' when a test of it failed, 'pass' when some passed and none failed, 'none' when nothing ran (all skipped, or no test). Why from the tests and not from
// the verdict: the verdict names only the first failing stage, but the reader should see every stage that broke. A stage whose own test did not run is not a
// pass, whatever smaller test of it did; and in a Run the two stages whose own test is hidden read 'later' (they run on Submit).
export const stageStates = (result) => {
  const state = new Map(STAGES.map(([id]) => [id, 'none']))
  for (const t of (result && result.tests) || []) {
    if (!state.has(t.stage)) continue
    if (t.status === 'fail') state.set(t.stage, 'fail')
    else if (t.status === 'pass' && state.get(t.stage) === 'none') state.set(t.stage, 'pass')
  }
  const tests = (result && result.tests) || []
  for (const [stage, id] of Object.entries(MAIN_TEST)) {
    if (state.get(stage) === 'fail') continue
    const main = tests.find((t) => t.id === id)
    if (main && main.status === 'skip') state.set(stage, 'none')
    else if (!main && result && result.mode === 'run' && HIDDEN_STAGES.includes(stage)) state.set(stage, 'later')
  }
  return state
}

// "9 of 12 visible tests passed" (Run) or "11 of 17 tests passed" (Submit). A skipped test did not run, so it is in neither number.
export const countText = (result, submitted) => {
  const ran = ((result && result.tests) || []).filter((t) => t.status === 'pass' || t.status === 'fail')
  if (!ran.length) return ''
  const passed = ran.filter((t) => t.status === 'pass').length
  return `${passed} of ${ran.length} ${submitted ? '' : 'visible '}tests passed`
}

// The tests of each stage that has any, in the judge's order. Why grouped by stage: the stage is what the verdict names, so "Doesn't Scale" and the Load rows meet.
export const groupByStage = (result) => {
  const tests = (result && result.tests) || []
  return STAGES.map(([id, title]) => ({ id, title, tests: tests.filter((t) => t.stage === id) })).filter((g) => g.tests.length > 0)
}

// Why a sentence for a test: a pass needs none; a failed or skipped test says why. A visible test of a Run carries the judge's full text; every other test has only
// its safe summary (a hidden test never carries more, and Submit's bands drop the numbers of the rest).
export const whyOf = (test) => {
  if (test.status === 'pass') return ''
  return (test.details && test.details.text) || test.summary || ''
}

// A busy fraction as a percentage. Why a ceiling: a part that gets thousands of times its capacity reads "over 999 %", not "100000 %"
export const percent = (busy) => (busy > 9.99 ? 'over 999 %' : `${Math.round(busy * 100)} %`)

// Why 4 %: our correct drawings' busiest part is 4.5 to 33 % busy at the peak, so only below that is "too big" a fair hint. The same edge as the judge's lowest band.
const IDLE_BUSY = 0.04
const IDLE_BAND = 'under 4 %'
// Why "may": the judge has not run the smaller sizes, so the page must not promise they pass
const SMALLER = 'so smaller sizes may pass too and cost less.'

// The line under the verdict about the busiest part, or ''. Why: a much too big design passes every test, and only this tells the reader so without scrolling.
export const busiestText = (result, submitted, nameOf) => {
  const parts = (result && result.parts) || []
  // Why nothing when a part is over 100 %: the failed tests already say it
  if (!parts.length || parts.some((p) => p.over)) return ''
  const accepted = result.verdict === 'design_accepted'
  // Why bands only on Submit: a figure would tell what the hidden load does
  if (submitted) return accepted && parts.every((p) => p.band === IDLE_BAND) ? `Every part is under 4 % busy at the peak, ${SMALLER}` : ''
  // Why finite only: a part with no figure cannot be ranked
  const known = parts.filter((p) => Number.isFinite(p.busy))
  if (!known.length) return ''
  const top = known.reduce((a, b) => (b.busy > a.busy ? b : a))
  // Why not rounded below 1 %: "0 % busy" would read as not used at all
  const share = top.busy < 0.01 ? 'under 1 %' : percent(top.busy)
  const line = `Busiest part at the peak: ${nameOf(top.id)}, ${share} busy.`
  // Why all parts: "every part is almost idle" must not speak for one that has no figure
  return accepted && known.length === parts.length && top.busy < IDLE_BUSY ? `${line} Every part is almost idle, ${SMALLER}` : line
}

// The "Headroom" numbers of a Run, when the judge sent them: how far the load can grow before something breaks
export const headroomText = (result) => {
  const t = ((result && result.tests) || []).find((x) => x.id === 'H-G09' && x.details && x.details.data)
  const d = t && t.details.data
  if (!d || !Number.isFinite(d.breakingMultiplier)) return ''
  return `The design holds up to about ${Number(d.breakingMultiplier.toFixed(1))} × the peak; the problem asks for ${d.required} ×.`
}

// Go for LLD (21 section 1, D2): what a tap says. Before a passed Submit for HLD it says to finish the HLD; after one, that the LLD screens are not built yet. While the
// newest Submit is still being read it says so, and after a failed read it asks to press again (the page also reads again), so a slow or failed read never makes
// the button claim a pass or a fail it does not know. `latest` is useHld's state: { state: 'idle' | 'loading' | 'ready' | 'error', hldDone }.
export const FINISH_FIRST = 'Finish the HLD first. LLD opens once Submit for HLD has passed.'
export const LLD_COMING = 'HLD is done. The LLD screens are coming soon; they are not built yet.'
export const CHECKING = 'Checking your last Submit for HLD. Press Go for LLD again in a moment.'
export const CHECK_FAILED = 'Could not check whether your HLD is done. Press Go for LLD again.'
export const lldNote = (latest) => {
  if (latest.state === 'loading') return CHECKING
  if (latest.state === 'error') return CHECK_FAILED
  return latest.state === 'ready' && latest.hldDone ? LLD_COMING : FINISH_FIRST
}
