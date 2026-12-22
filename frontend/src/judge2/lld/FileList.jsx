// FileList: one group of files in the code screen's sidebar: a heading and a button per file. Its own module so it can be drawn in a test without the editor.

// `onDelete(id, name)` is given only for unused and old files. Why a real button beside the file, not a menu or a hover icon: Tab and Enter reach it
export const Files = ({ title, rows, active, onOpen, onDelete }) =>
  rows.length > 0 && (
    <section className="lld2-group" aria-label={title}>
      <h4>{title}</h4>
      <ul>
        {rows.map((r) => (
          <li key={r.id}>
            <button type="button" className={`lld2-file ${active === r.id ? 'on' : ''}`} aria-current={active === r.id ? 'true' : undefined} onClick={() => onOpen(r.id)}>
              <span className="lld-name">{r.name}</span>
              {r.kind && <span className="lld2-kind">{r.kind}</span>}
              {r.bad && <span className="tab-dot error" role="img" aria-label="Has an error" />}
            </button>
            {onDelete && <button type="button" className="btn ghost sm" aria-label={`Delete ${r.name}`} onClick={() => onDelete(r.id, r.name)}>Delete</button>}
          </li>
        ))}
      </ul>
    </section>
  )
