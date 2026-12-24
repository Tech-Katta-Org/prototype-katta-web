// Why apart from the screens: which source the page uses is one rule, tested in Node
import { createAuth } from './auth.js'
import { use } from './index.js'
import { createRemote } from './remote.js'

// signed in means the API, signed out leaves the browser's own; a check that fails is thrown, never read as "signed out"
export async function choose(request) {
  const auth = createAuth(request)
  const user = await auth.me()
  const remote = user && createRemote({ request, user })
  if (remote) use(remote)
  return { auth, user, remote }
}
