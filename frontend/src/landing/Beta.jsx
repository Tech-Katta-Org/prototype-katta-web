// Beta: "Free while in beta" (FRONTEND.md 3.3). Signed out, the call is to sign in with Google (the same panel the header opens); signed in,
// it is the dashboard. "Solve your first problem" is there either way, because signing in is not needed to start.
import { Link } from '../router.js'
import { useAuth } from '../auth.jsx'
import { requestSignIn } from '../shell/AccountControl.jsx'

export const Beta = () => {
  const { status } = useAuth()
  return (
    <section className="beta page" aria-labelledby="beta-h">
      <div className="beta-box">
        <p className="kicker mono">Free while in beta</p>
        <h2 className="headline sm" id="beta-h"><span className="thin">Everything is open.</span> <span className="heavy">Sign in to keep your progress.</span></h2>
        <p className="lead">Read every article and run every test without an account. Sign in with Google and what you read and solve follows you to every device.</p>
        <div className="actions">
          {/* nothing is shown while the session is still being checked, so a signed-in reader never sees a sign-in button flash */}
          {status === 'out' && <button className="btn primary lg" type="button" onClick={requestSignIn}>Sign in with Google</button>}
          {status === 'in' && <Link className="btn primary lg" to="/home">Go to your dashboard<span aria-hidden="true"> →</span></Link>}
          <Link className="btn lg" to="/problems/order-status-updates">Solve your first problem<span aria-hidden="true"> →</span></Link>
        </div>
      </div>
    </section>
  )
}
