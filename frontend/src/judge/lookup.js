// The components lookup the judge core takes (JUDGE.md 8.5, 8.6), rebuilt from the data dev/judge-bundle.mjs wrote from the API's components file.
// Why here and not in the worker: a plain function of data, so a unit test can run it without Pyodide.

// Same shape and rules as the API's services/componentStore.js buildLookup: a block carries the settings and capacity model, a cloud service is its block
// under its own id and title. propsByKey is a Map so a reader-chosen key like "constructor" can never reach Object.prototype (a Map does not cross JSON,
// so the data holds the settings as a list and the Map is rebuilt here, as the runner does).
export const buildLookup = ({ blocks, services }) => {
  const byBlock = new Map(blocks.map((b) => [b.id, { ...b, propsByKey: new Map(b.props.map((p) => [p.key, p])) }]))
  const lookup = new Map(byBlock)
  for (const [id, title, block] of services) {
    const base = byBlock.get(block)
    // a service whose block is missing means the components file and this build disagree: fail at start, not in the middle of a judge run
    if (!base) throw new Error(`component ${id} names the unknown block ${block}`)
    lookup.set(id, { ...base, id, title })
  }
  return lookup
}
