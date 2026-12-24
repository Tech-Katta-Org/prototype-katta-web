// Why this file: the four calls about who is signed in (API routes/auth.js)
import { readText, remove, writeText } from './store.js'

// Why one flag in this browser: when the API is down it is all that tells a visitor from a signed-in person
const FLAG = 'signedin'
const remember = (signedIn) => (signedIn ? writeText(FLAG, '1') : remove(FLAG))
// unreadable storage counts as never signed in
export const wasSignedIn = () => readText(FLAG, () => true, null) !== null

// Why apart from signOut: a deleted account has no session left to end, but the flag must go or a later outage would lock this visitor out
export const forgetSignIn = () => remember(false)

export const createAuth = (request) => ({
  // null when signed out; any other failure is thrown, so a signed-in person is never taken for a visitor
  async me(options) {
    try {
      const { user } = await request('GET', '/v1/auth/me', options)
      remember(user)
      return user
    } catch (error) {
      if (error.status !== 401) throw error
      remember(false)
      return null
    }
  },
  config: () => request('GET', '/v1/auth/config'),
  async signIn(credential, termsAccepted) {
    const answer = await request('POST', '/v1/auth/google', { body: { credential, termsAccepted } })
    remember(true)
    return answer
  },
  async signOut(everywhere) {
    try {
      await request('POST', everywhere ? '/v1/auth/signout-all' : '/v1/auth/signout')
    } catch (error) {
      // a 401 means this browser is signed out already
      if (error.status === 401) remember(false)
      throw error
    }
    remember(false)
  },
})
