// Why this file: the four calls about who is signed in (API routes/auth.js)
export const createAuth = (request) => ({
  // null when signed out; any other failure is thrown, so a signed-in person is never taken for a visitor
  async me() {
    try {
      return (await request('GET', '/v1/auth/me')).user
    } catch (error) {
      if (error.status === 401) return null
      throw error
    }
  },
  config: () => request('GET', '/v1/auth/config'),
  signIn: (credential, termsAccepted) => request('POST', '/v1/auth/google', { body: { credential, termsAccepted } }),
  signOut: (everywhere) => request('POST', everywhere ? '/v1/auth/signout-all' : '/v1/auth/signout'),
})
