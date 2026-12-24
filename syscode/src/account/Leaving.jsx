import { account } from '../account.js'
import { Dialog } from './Dialog.jsx'
import { inWords } from './left.js'

// Why asked after sign-out: what stays in the browser can matter on a shared computer, and removing it cannot be undone
export function Leaving({ left }) {
  const unsaved = inWords(left.unsaved)
  const own = inWords(left.own)
  const keep = () => account.finishSignOut(false)
  return (
    <Dialog title="You are signed out" onClose={keep}>
      <p>Some work is still in this browser. On a shared computer, remove it.</p>
      {unsaved && <p>Not yet saved to your account: {unsaved}.</p>}
      {own && <p>Made without signing in, which anyone using this browser can see: {own}.</p>}
      <p className="quiet">Removing cannot be undone. Work already in your account stays there.</p>
      <div className="acts">
        {/* Why first: the dialog focuses it, and the safe answer is the one Enter gives */}
        <button type="button" className="btn" onClick={keep}>
          Keep it here
        </button>
        <button type="button" className="btn primary" onClick={() => account.finishSignOut(true)}>
          Remove from this browser
        </button>
      </div>
    </Dialog>
  )
}
