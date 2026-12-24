// Why this file: moving this browser's drawings to the account, with one rule: a drawing already in the account is never overwritten
const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000))
// Why a limit: a server that answers 429 for ever must not hold the dialog for ever
const TRIES = 4

// `drawings` are [{ slug, doc }]; answers the slugs that were added, skipped and failed
export async function uploadDrawings({ drawings, remote, onProgress = () => {}, sleep = wait }) {
  const out = { added: [], skipped: [], failed: [] }
  for (const [i, { slug, doc }] of drawings.entries()) {
    onProgress(i)
    for (let attempt = 1; ; attempt++) {
      try {
        const account = await remote.serverWorkspace(slug)
        if (account.doc !== null) out.skipped.push(slug)
        else {
          await remote.putCanvas(slug, doc, account.version)
          out.added.push(slug)
        }
      } catch (error) {
        if (error.status === 429 && attempt < TRIES) {
          await sleep(error.retryAfter ?? 60)
          continue
        }
        // saved meanwhile by another tab: that one stays
        ;(error.status === 409 ? out.skipped : out.failed).push(slug)
      }
      break
    }
  }
  return out
}
