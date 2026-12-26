// Why this file: the only way in to accounts. main.jsx imports it only in a build with VITE_API_URL.
import { setAccount } from '../account.js'
import { forgetSignIn } from '../backend/auth.js'
import { choose } from '../backend/choose.js'
import { createGaps } from '../backend/gaps.js'
import { createHttp } from '../backend/http.js'
import { setCompiler } from '../backend/languages.js'
import { createLldCompile } from '../backend/lld-compile.js'
import { listWork, removeSignedOutWork, signedOutWork } from '../backend/local.js'
import { Overlays, SignInButton } from './Account.jsx'
import { DeleteAccount } from './DeleteAccount.jsx'
import { session } from './session.js'
import { watchOtherTabs } from './tabs.js'
import './account.css'

// Why again on leaving: an open drawing keeps a copy while the page closes, which would bring back what was just removed
function removeForGood(wipe) {
  wipe()
  addEventListener('pagehide', wipe)
  document.addEventListener('visibilitychange', wipe)
}

// Why asked once and before the first screen: one page never mixes two sources (choose.js says what a failed check means)
export async function connect(base) {
  const request = createHttp({ base })
  // Why also signed out: a C++ design is compiled by the server and run in the browser, and neither needs an account
  setCompiler(createLldCompile({ request }))
  const { auth, user, remote } = await choose(request)
  request.onEnd(() => session.set({ ended: true, failed: null }))
  const tabs = watchOtherTabs(user?.id ?? null, request.end)
  const gaps = user && createGaps(user.id)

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
    gaps?.dropSubmits()
    // Why asked only when something is left: most sign-outs need no question
    const left = gaps && { unsaved: gaps.unconfirmed(), own: signedOutWork() }
    const any = left && [...Object.values(left.unsaved), ...Object.values(left.own)].some(Boolean)
    // Why before request.end: that shows the signed-out line, which `leaving` hides
    if (any) session.set({ leaving: true, left, failed: null })
    request.end()
    if (!any) location.reload()
  }

  // Why here: the sign-out question's two answers; keeping is only the reload
  const finishSignOut = (remove) => {
    if (remove) {
      removeForGood(() => {
        gaps.removeUnconfirmed()
        removeSignedOutWork()
      })
    }
    location.reload()
  }

  // Why after the server has said yes, never before: a refusal must leave everything as it was
  const forget = (alsoOwn) => {
    session.set({ leaving: true })
    request.end()
    removeForGood(() => {
      gaps.removeAll()
      if (alsoOwn) removeSignedOutWork()
      forgetSignIn()
    })
    // the other tabs of this person stop sending, as after a sign-out
    tabs.postMessage(null)
  }

  // Why loaded on demand: few visits delete or download, and neither belongs in the first view
  const deleteAccount = async (typed, unsure) => (await import('../backend/deletion.js')).deleteAccount({ request, auth }, typed, { unsure })
  const download = async () => (await import('../backend/download.js')).accountFile({ request, remote, user })

  // `request` goes along for the contest pages: one helper for every call to the API
  setAccount({ user, auth, request, remote, listWork, signOut, finishSignOut, deleteAccount, download, forget, signedOutWork, SignInButton, Overlays, DeleteAccount })
}
