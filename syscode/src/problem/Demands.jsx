// Why in the description: in LLD mode the reader needs what every code must do beside the problem, not only beside a result
import { loadLld } from '../code/data.js'
import { useLoad } from '../useLoad.js'
import { LoadError } from '../Waiting.jsx'
import { Rich } from './Rich.jsx'

export function Demands({ slug }) {
  const load = useLoad(() => loadLld(slug), slug)
  if (load.status === 'error') return <LoadError error={load.error} code={load.code} retry={load.retry} />
  if (load.status !== 'ready') return null
  return (
    <>
      <h3>What your code must do</h3>
      <ul className="bullets">
        {load.data.demands.map((demand) => (
          <li key={demand.text}>
            <Rich text={demand.text} />
          </li>
        ))}
      </ul>
    </>
  )
}
