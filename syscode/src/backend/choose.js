// Why apart from the screens: which source the page uses is one rule, tested in Node
import { createAuth, wasSignedIn } from './auth.js'
import { use } from './index.js'
import { createRemote } from './remote.js'

// Why 8 s: enough for a slow phone or a server that is just waking, and nothing is on screen until this answers
const FIRST_CHECK_MS = 8_000
// Why only these: no answer (a time-out too) and 5xx say nothing about the visitor; any other answer is a fault to show
const isDown = ({ status }) => status === 0 || status >= 500

// signed in means the API, signed out leaves the browser's own
export async function choose(request, { limit = FIRST_CHECK_MS } = {}) {
  const auth = createAuth(request)
  let user = null
  try {
    user = await auth.me({ limit })
  } catch (error) {
    // Why thrown after a sign-in: that person's work must not be written to this browser's own storage
    if (!isDown(error) || wasSignedIn()) throw error
  }
  const remote = user && createRemote({ request, user })
  if (remote) use(remote)
  return { auth, user, remote }
}
