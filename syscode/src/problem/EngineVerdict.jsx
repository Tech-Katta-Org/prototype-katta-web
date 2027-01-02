import { useContext, useState } from 'react'
import { EngineContext } from '../engine/context.js'
import { LookInside, PartLinks } from '../inside/InsideBar.jsx'
import { Icon } from '../shell/icons.jsx'
import { causesOf, figuresOf, headOf, isIdle, pillarsOf, repairOf } from './engineResult.js'
import { Link } from '../Link.jsx'
import { readMore } from './readMore.js'
import { Requests } from './Requests.jsx'

// Why cut and not hidden: a step may hold a whole answer, but an error's last words are often the ones that help
function Step({ words, all }) {
  const [whole, setWhole] = useState(false)
  return (
    <span>
      {whole ? all : words}{' '}
      {all && (
        <button type="button" className="link" aria-expanded={whole} onClick={() => setWhole(!whole)}>
          {whole ? 'Show less' : 'Show all'}
        </button>
      )}
    </span>
  )
}

// the engine's own steps of one test
const Story = ({ story }) => (
  <ol className="story">
    {story.map(({ at, words, all }, i) => (
      <li key={i} className={at ? undefined : 'plain'}>
        {at && <time>{at}</time>}
        <Step words={words} all={all} />
      </li>
    ))}
  </ol>
)

// Why the number of the wrong one: it says what the folded list has to show
const askedWords = ({ blocks, wrong, slow }) => {
  const all = blocks.reduce((sum, one) => sum + one.requests.length, 0)
  return `Show the ${all === 1 ? 'request' : `${all} requests`} of this test${wrong.length === 1 ? ` (number ${wrong[0]} is the ${slow ? 'slowest' : 'wrong one'})` : ''}`
}

// The way to the file or the setting that the failure names; nothing where the drawing has no such part (or no engine page)
function Repair({ words }) {
  const engine = useContext(EngineContext)
  const repair = repairOf(words)
  const id = repair && engine && [...engine.names].find(([, name]) => name === repair.part)?.[0]
  if (!id) return null
  const code = repair.kind === 'code'
  if (code && engine.drawing.code?.[repair.part] === undefined) return null
  return (
    <p className="in-links">
      <button type="button" className="link" onClick={() => (code ? engine.open(id, repair.line) : engine.show(id))}>
        {code ? `Open ${repair.part}.py` : `Open the settings of ${repair.part}`}
      </button>
    </p>
  )
}

// Why its own block: a mistake, the tests it failed and what happened belong together, and the first is open so nobody has to press to learn it
// `several`: the first one's long list of requests pushed the other causes out of the panel, so it waits behind one press
function Cause({ cause, open, several, stale, inside, recoversIn }) {
  const words = [cause.why, cause.request, cause.detail, cause.seen, ...cause.story.map((step) => step.all ?? step.words)].join('. ')
  const slow = Boolean(cause.asked?.slow) && cause.story.length > 0
  const read = readMore(words)
  return (
    <li className="fail">
      <details open={open || undefined}>
        <summary className="row">
          <span className="st">
            <Icon name="x" />
            <span className="sr">Failed</span>
          </span>
          {/* Why counted on the closed card too: one cause behind six failed tests is the first thing to repair.
              Why inside the title: as a column of its own it was squeezed to three letters a line on a phone */}
          <b>
            {cause.why}
            {cause.tests.length > 1 && <span className="quiet"> ({cause.tests.length} tests failed)</span>}
          </b>
        </summary>
        {cause.request && <p>{cause.request}</p>}
        {cause.detail && <p>{cause.detail}</p>}
        {cause.seen && <p>First seen as: {cause.seen}.</p>}
        {/* Why first: it leads to what is to change; looking inside only shows what happened. Not after a change, as the line may have moved */}
        {!stale && <Repair words={words} />}
        <PartLinks inside={inside} tests={cause.tests} words={words} asked={cause.asked && { test: cause.asked.test, number: cause.asked.wrong[0] }} />
        {/* Why after the ways to the design: what to change comes first, why it works like that second */}
        {read && (
          <p className="in-links">
            Read:{' '}
            <Link className="link" to={read.to}>
              {read.words}
            </Link>
          </p>
        )}
        <p className="quiet">
          Failed {cause.tests.length === 1 ? 'test' : 'tests'}: {cause.tests.join(', ')}.
        </p>
        {/* Why before the requests and open: a slow answer shows no mistake, and people guessed for hours with the cause folded away below */}
        {slow && (
          <>
            <h4>Where the time went</h4>
            <Story story={cause.story} />
          </>
        )}
        {cause.asked && !several && <Requests asked={cause.asked} recoversIn={recoversIn} />}
        {cause.asked && several && (
          <details className="inside">
            <summary>{askedWords(cause.asked)}</summary>
            <Requests asked={cause.asked} recoversIn={recoversIn} />
          </details>
        )}
        {cause.story.length > 0 && !slow &&
          (cause.asked ? (
            <details className="inside">
              <summary>What happened inside</summary>
              <Story story={cause.story} />
            </details>
          ) : (
            <>
              <h4>{cause.story[0].at ? 'What happened' : 'Where the time went'}</h4>
              <Story story={cause.story} />
            </>
          ))}
      </details>
    </li>
  )
}

// Why beside the tests and in no score: a design may pass with one machine, and the reader should still know what that means
function Pillar({ title, about, untested, tests: [passed, all], failed, findings, speeds = [], quick, inside }) {
  return (
    <section className="pillar">
      <h4>
        {title} <span className="quiet">{all ? `${passed} of ${all} tests passed: ${about}` : untested ? 'not tested in this run; Submit tests it' : quick ? 'this is what your drawing shows' : about}</span>
      </h4>
      {speeds.length > 0 && (
        <ul className="speeds" aria-label="Speed of each address in the busiest second">
          {speeds.map((one) => (
            <li key={one.address}>
              <code>{one.address}</code>
              {/* Why a word too: colour alone must not carry it */}
              <span className={one.slow ? 'slow' : undefined}>
                {one.words}
                {one.slow && <b> (too slow)</b>}
              </span>
            </li>
          ))}
        </ul>
      )}
      {failed && <p className="quiet">Why they failed is under “To fix”.</p>}
      <ul className="checks">
        {findings.map((one) => (
          <li key={one.words} className={one.good ? 'pass' : 'advice'}>
            <div className="row">
              <span className="st">
                <Icon name={one.good ? 'check' : 'warn'} />
                <span className="sr">{one.good ? 'Good' : 'To improve'}</span>
              </span>
              <span>{one.words}</span>
            </div>
            <PartLinks inside={inside} words={one.words} />
          </li>
        ))}
      </ul>
    </section>
  )
}

// The new judge engine's answer inside the Result panel, in the look of the other verdicts
export function EngineVerdict({ judging }) {
  const { result, saved, quick } = judging.outcome
  const { inside, recoversIn } = judging
  const head = headOf(result, quick)
  const causes = causesOf(result.tests)
  const passed = result.tests.filter((t) => t.passed && !isIdle(t))
  const idle = result.tests.filter(isIdle)
  const pillars = pillarsOf(result, quick)
  const figures = figuresOf(result)
  return (
    <div className="result">
      {judging.stale && <p className="stale">Your design changed after this result.</p>}
      {/* Why larger after a pass: it read as one line of a log */}
      <div className={`verdict ${judging.stale ? 'old' : head.tone}${judging.win ? ' won' : ''}`}>
        <h2>{judging.stale ? `Before your change: ${head.title}` : head.title}</h2>
        <span className="quiet">{head.line}</span>
      </div>
      {head.detail && <p>{head.detail}</p>}
      {saved === false && <p className="stale">Your browser did not save this submission.</p>}
      {judging.win}
      {/* Why only here after a pass: nothing is to repair then, and the parts are the next thing to look at */}
      {causes.length === 0 && <LookInside inside={inside} />}
      {causes.length > 0 && (
        <section>
          <h3>To fix</h3>
          <ul className="checks">
            {causes.map((cause, i) => (
              <Cause key={`${judging.verdicts}-${cause.key}`} cause={cause} open={i === 0} several={causes.length > 1} stale={judging.stale} inside={inside} recoversIn={recoversIn} />
            ))}
          </ul>
        </section>
      )}
      {/* Why under the failures: above them the test picker and the parts pushed the first mistake below the edge of the panel */}
      {causes.length > 0 && <LookInside inside={inside} />}
      {pillars.length > 0 && (
        <section>
          <h3>How good it is</h3>
          {pillars.some((one) => one.findings.some((f) => !f.good)) && <p className="quiet">A line with a warning is advice. It does not change your marks.</p>}
          {pillars.map((one) => (
            <Pillar key={one.key} title={one.title} about={one.about} untested={one.untested} tests={one.tests} failed={one.failed} findings={one.findings} speeds={one.speeds} quick={quick} inside={inside} />
          ))}
        </section>
      )}
      {figures.length > 0 && (
        <section>
          <h3>Speed and cost</h3>
          <dl className="figures">
            {figures.map(([name, value]) => (
              <div key={name}>
                <dt>{name}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      {passed.length > 0 && (
        <section>
          <h3>Passed</h3>
          <ul className="checks">
            {passed.map((t) => (
              <li key={t.name} className="pass">
                <div className="row">
                  <span className="st">
                    <Icon name="check" />
                    <span className="sr">Passed</span>
                  </span>
                  <b>{t.name.slice(0, 1).toUpperCase() + t.name.slice(1)}</b>
                </div>
              </li>
            ))}
          </ul>
          {idle.length > 0 && <p className="quiet">Not needed, as your design has no such part: {idle.map((t) => t.name).join(', ')}.</p>}
        </section>
      )}
    </div>
  )
}
