// Why its own component: results, errors and replies all point at a line of the reader's code the same way
export const Where = ({ file, path, line, onOpen }) => {
  const words = `${file}${line ? ` line ${line}` : ''}`
  // Why plain text without a path: a file the reader no longer has cannot be opened, and a dead button is worse than none
  return path ? (
    <button type="button" className="link where" onClick={() => onOpen(path, line)}>
      {words}
    </button>
  ) : (
    <span className="where">{words}</span>
  )
}
