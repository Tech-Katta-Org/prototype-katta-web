// Why this file: switches for whole features, flipped here in the code and live after a merge

// Google sign-in, off by the owner's word of 2026-12-30. While off the build holds no account code and calls no API: work stays in the
// browser, Submit runs every test there, and the Contest tab, which needs accounts, is gone. Accounts and their data stay on the server.
// Before `true`: every address of the site must be an authorised JavaScript origin of the Google client
export const SIGN_IN = false

// The Build pages: designs that the judge engine really runs (src/build/, the API's /v1/engine). It needs no sign-in
export const BUILD = true
