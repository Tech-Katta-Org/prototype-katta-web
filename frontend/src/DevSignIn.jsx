// DevSignIn: a sign-in without Google, for local runs against the dev harness (dev/harness.mjs), whose fake verifier
// accepts "dev:<name>". It is only ever imported when VITE_DEV_SIGNIN=1 (see Header.jsx), so it is not in a normal build.
import { useState } from 'react'
import { useAuth } from './auth.jsx'

export default function DevSignIn() {
  const { signInWith } = useAuth()
  const [name, setName] = useState('dev')
  return (
    <span className="dev-signin">
      <input aria-label="Dev user name" value={name} onChange={(e) => setName(e.target.value.replace(/[^A-Za-z0-9_-]/g, ''))} size={8} />
      <button className="btn" onClick={() => signInWith(`dev:${name || 'dev'}`)}>Dev sign-in</button>
    </span>
  )
}
