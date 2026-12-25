// Why its own file: the normal page's and a contest's failed HLD Submit mark the problem the same way (remote.js, contest/source.js)

// Why: the API marks a problem attempted only when a drawing is first saved, so a failed Submit of an untouched drawing would not count.
// Best effort, and never over an existing tick: the verdict matters more than this mark.
export async function markAttempted(request, slug) {
  const tick = `/v1/me/progress/problems/${encodeURIComponent(slug)}`
  try {
    if (!(await request('GET', tick)).status) await request('PUT', tick, { body: { status: 'attempted' } })
  } catch {
    // the next saved drawing marks it
  }
}
