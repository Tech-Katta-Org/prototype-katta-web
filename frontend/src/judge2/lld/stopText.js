// The words for a run the page had to end. In a file of their own because both sites say them.
// `info`: the runner's { at: { done, total, title, endpoint, error }, hard }; `again` names the button
export const stopText = ({ at, hard } = {}, again = 'Run') => {
  if (!at) return `Stopped after 30 seconds. Look for a loop that never ends, then ${again} again.`
  const why = hard ? 'Stopped after 90 seconds, the longest a run may take.' : `Stopped: no test finished for ${again === 'Submit' ? 60 : 30} seconds.`
  const where = ` It was running "${at.title}"${at.endpoint ? ` (${at.endpoint})` : ''}, after ${at.done} of ${at.total} tests.`
  const e = at.error
  // Why the first error: a crash that repeats is the usual reason a run never ends
  const first = e ? ` The first error before that: ${e.file ? `${e.file}${e.line ? ` line ${e.line}` : ''}: ` : ''}${e.kind}: ${e.message}` : ''
  const next = hard ? ` Make that request cheaper, then ${again} again.` : ` Look for a loop that never ends or a very slow request there, then ${again} again.`
  return `${why}${where}${first}${first && !/[.!?]$/.test(first) ? '.' : ''}${next}`
}
