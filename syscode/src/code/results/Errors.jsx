import { plainWords } from '@renovate/judge2/lld/view.js'
import { Icon } from '../../shell/icons.jsx'
import { Where } from './Where.jsx'

// Why one row shape for every source: an error reads the same whether a Run, a Submit or a request found it
export const ErrorRows = ({ list, names, onOpen }) => (
  <ul className="errs">
    {list.map((e, i) => (
      // Why the index too: two files can fail with one message and no line
      <li key={`${e.file}:${e.line}:${i}`}>
        <Icon name="x" />
        <span>
          {e.file && <Where file={e.file} path={e.path} line={e.line} onOpen={onOpen} />}
          <span className="msg">{plainWords(e.message, names)}</span>
        </span>
      </li>
    ))}
  </ul>
)

// `judged`: something has been judged, so "no errors" is a true statement
export const Errors = ({ groups, judged, names, onOpen }) => (
  <>
    {groups.length === 0 && <p className="quiet">{judged ? 'No errors were found in your files.' : 'Run to check your files.'}</p>}
    {groups.map((group) => (
      <section key={group.id} aria-label={group.title}>
        <h3>
          {group.title}
          {group.old && <span className="stale"> · {group.unknown ? 'may be from other code' : 'from before your last edit'}</span>}
        </h3>
        <ErrorRows list={group.list} names={names} onOpen={onOpen} />
      </section>
    ))}
  </>
)
