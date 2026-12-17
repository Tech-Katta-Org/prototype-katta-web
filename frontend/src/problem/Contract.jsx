// Contract: the table of functions the design must provide, in the problem's Description (FRONTEND.md 4.3, 6). Each row says who
// calls the function, how much of the traffic it takes and the latency it is held to. A function no service file defines yet is
// red (and says so in words, since colour alone is not enough); it turns normal as soon as a file defines it. The check reads
// the files in the browser, so it follows the typing and needs no run.
import { contractStatus } from './files.js'

export const Contract = ({ judge, files, servicePaths }) => {
  if (!judge || !Array.isArray(judge.functions) || judge.functions.length === 0) return null
  const clientTitle = new Map((judge.clients || []).map((c) => [c.id, c.title]))
  const rows = contractStatus(judge, files, servicePaths)
  return (
    <section data-testid="contract">
      <h2>Functions to build</h2>
      <p className="muted small">Write each function in a service file. A red one is not defined yet.</p>
      <table className="contract">
        <thead>
          <tr><th>Function</th><th>Called by</th><th>Traffic</th><th>Target</th></tr>
        </thead>
        <tbody>
          {rows.map((fn) => (
            <tr key={fn.name} className={fn.defined ? '' : 'missing'} data-defined={fn.defined ? 'yes' : 'no'}>
              <td>
                <code>{fn.name}({(fn.params || []).join(', ')})</code>
                {fn.returns && <div className="muted small">returns {fn.returns}</div>}
                {!fn.defined && <div className="small">Not defined yet</div>}
              </td>
              <td>{clientTitle.get(fn.client) || fn.client}</td>
              <td>{Math.round(fn.share * 100)}%</td>
              <td>{fn.latencyMs} ms</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
