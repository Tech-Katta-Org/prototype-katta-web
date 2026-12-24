import { account } from '../account.js'
import { Leaving } from './Leaving.jsx'
import { SignIn } from './SignIn.jsx'
import { Upload } from './Upload.jsx'
import { session, useSession } from './session.js'

// Why also after a session ends: the way back in must be in the bar, not only in the line
export function SignInButton() {
  const { ended } = useSession()
  if (account.user && !ended) return null
  return (
    <button type="button" className="btn signin" onClick={() => session.set({ signingIn: true })}>
      Sign in
    </button>
  )
}

// Why in one place above every page: these must show on the problem page too
export function Overlays() {
  const { ended, signingIn, failed, leaving, left } = useSession()
  return (
    <>
      {/* Why not while leaving: the reader asked to go, so "sign in to go on saving" would be wrong */}
      {!leaving && (ended || failed) && (
        <p className="warn ended" role="alert">
          {failed ?? 'You are signed out. Sign in to go on saving.'}
          {ended && (
            <button type="button" className="tbtn" onClick={() => session.set({ signingIn: true })}>
              Sign in
            </button>
          )}
        </p>
      )}
      {signingIn && <SignIn onClose={() => session.set({ signingIn: false })} />}
      {account.user && !ended && <Upload />}
      {left && <Leaving left={left} />}
    </>
  )
}
