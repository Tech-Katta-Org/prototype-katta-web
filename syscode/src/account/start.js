// Why this file: the only way in to accounts. main.jsx imports it only in a build with VITE_API_URL.
import { setAccount } from '../account.js'
import { choose } from '../backend/choose.js'
import { createHttp } from '../backend/http.js'
import { listDrawings } from '../backend/local.js'
import { Overlays, SignInButton } from './Account.jsx'
import { session } from './session.js'
import { watchOtherTabs } from './tabs.js'
import './account.css'

// Why asked once and before the first screen: one page never mixes two sources. A failed check is thrown, not read as "signed out".
export async function connect(base) {
  const request = createHttp({ base })
  const { auth, user, remote } = await choose(request)
  request.onEnd(() => session.set({ ended: true, failed: null }))
  watchOtherTabs(user?.id ?? null, request.end)

  // Why a reload after both: every page then starts again from the right source
  const signOut = async (everywhere) => {
    try {
      await auth.signOut(everywhere)
    } catch (error) {
      if (error.status !== 401) return session.set({ failed: 'Sign-out did not work. Check your connection and try again.' })
      // Why said: the API needs a live session to end the others, so after a 401 they are all still signed in
      if (everywhere) {
        request.end()
        return session.set({ failed: 'You are signed out here, but not on your other devices. Sign in and choose “Sign out everywhere” again.' })
      }
      // already signed out here is what was asked for
    }
    request.end()
    location.reload()
  }

  setAccount({ user, auth, remote, listDrawings, signOut, SignInButton, Overlays })
}
