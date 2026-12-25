// Why apart from PrivateRun.jsx: when a private run is started, and when the button may be pressed, are tested without a browser

// Why the contest is read again first: another tab or device may have started a run, and starting one here would remove it and its result
// without "Start again?" having been asked. `shown` is the start time on the page, or null. False: nothing was sent
export async function startRun({ api, id, name, shown }) {
  const { virtual } = await api.get(id)
  if (virtual?.startedAt && virtual.startedAt !== shown) return false
  await api.virtual(id, name)
  return true
}

// Why until the start time changes: the page still shows the old state until its refresh arrives, and a second press would replace the new run.
// `from` is the start time shown when a press got through, undefined when none did
export const startLocked = (busy, from, shown) => busy || from === shown
