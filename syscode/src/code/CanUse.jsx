// Why this file: what the judge takes and refuses, in the code screen before the first Run, so that finding it out costs no Run

// Why closed: it is looked up, not read through, and the editor needs the height
// `limits` are the judge's lists (dev/can-use.mjs), `blocks` the kinds of the drawing's parts, `calls` each code file's notes as the drawing is now;
// `cpp` is cpp.js for a design in C++: its lists stand in the place of Python's
export function CanUse({ limits, blocks, calls, cpp }) {
  const { imports, sql, kv } = limits
  return (
    <details className="canuse">
      <summary>What you can use</summary>
      {cpp ? (
        <>
          <h4>C++ headers</h4>
          <p>
            {'#include "katta.h"'} is enough: it brings the parts and most of the standard library. Your own headers, and these: {cpp.CAN_INCLUDE.join(', ')}.
          </p>
          <ul>
            {cpp.CANNOT_INCLUDE.map((line) => (
              <li key={line}>Not available: {line}.</li>
            ))}
          </ul>
        </>
      ) : (
        <>
          <h4>Python imports</h4>
          <p>Only these, and from katta: {imports.join(', ')}.</p>
        </>
      )}
      {calls.map(({ path, name, lines }) => (
        <section key={path}>
          <h4>Calls for the parts on your drawing, from {name}</h4>
          {lines.length ? <pre>{lines.join('\n')}</pre> : <p>No arrow leaves this part yet. Draw one to see the calls.</p>}
        </section>
      ))}
      {/* Why only with the part on the drawing: the list is long, and it is no use without that store */}
      {blocks.includes('sql-database') && (
        <section>
          <h4>SQL that is not available</h4>
          <ul>
            {sql.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}
      {/* Why not for C++: these are the names of the Python client's calls, and C++'s stand in its file */}
      {!cpp && blocks.includes('key-value-store') && (
        <section>
          <h4>Key-value store, with kv(name)</h4>
          <ul>
            <li>Calls: {kv.calls.join(', ')}.</li>
            {/* Why its own line: an update that counts needs the new value, and nothing comes back unless asked */}
            {kv.returns && (
              <li>
                update_item gives nothing back unless asked: ReturnValues="UPDATED_NEW" (or {kv.returns.filter((w) => w !== 'UPDATED_NEW').join(', ')}) puts the values in
                result["Attributes"].
              </li>
            )}
            {!kv.transactions && <li>One call changes one item. There is no transaction across items.</li>}
            <li>One item is at most {kv.itemKb} KB.</li>
            {kv.refused.map((line) => (
              <li key={line}>Not available: {line}.</li>
            ))}
          </ul>
        </section>
      )}
    </details>
  )
}
