import { percent } from '@renovate/judge2/hld/view.js'

// Why two shapes: a Run has the measured figures, a Submit only bands (submit/band.js), and the screen shows what it was given
export function Numbers({ result, nameOf }) {
  const { parts, endpoints } = result
  return (
    <>
      {parts.length > 0 && (
        <section>
          <h3>Parts at the peak</h3>
          <ul className="peak">
            {parts.map((p) => (
              <li key={p.id} className={p.over ? 'over' : undefined}>
                <span>{nameOf(p.id)}</span>
                {p.busy === undefined ? (
                  <b>{p.band}</b>
                ) : (
                  <>
                    <i aria-hidden="true" style={{ '--busy': `${Math.min(100, Math.round(p.busy * 100))}%` }} />
                    <b>{percent(p.busy)} busy</b>
                  </>
                )}
                {p.over && <em>over capacity</em>}
              </li>
            ))}
          </ul>
        </section>
      )}
      {endpoints.length > 0 && (
        <section>
          <h3>Endpoints</h3>
          <ul className="peak ends">
            {endpoints.map((e) => (
              <li key={e.key} className={e.withinTarget === false ? 'over' : undefined}>
                <code>{e.key}</code>
                <b>
                  {e.p99Ms === undefined || e.p99Ms === null ? '' : `p99 ${Math.round(e.p99Ms)} ms, `}
                  {e.targetMs ? `target ${e.targetMs} ms` : 'no target'}
                </b>
                <em>{e.served === false ? 'not served' : e.withinTarget === false ? 'too slow' : 'within target'}</em>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
