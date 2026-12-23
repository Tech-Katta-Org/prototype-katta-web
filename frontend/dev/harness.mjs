// harness: runs the REAL API app (from a sibling checkout of prototype-katta-api) on an in-memory MongoDB, with a fake
// Google verifier, so the frontend can be tried and tested without Google, a database or any secret.
//   npm run harness            (API_DIR points at the API checkout, default ../../prototype-katta-api)
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
export const API_DIR = path.resolve(process.env.API_DIR || path.join(frontendRoot, '../../prototype-katta-api'))
// the only origin the API accepts writes from (FRONTEND_ORIGIN in a real deploy): the Vite dev server
export const DEV_ORIGIN = 'http://localhost:5173'

// The fake verifier: "dev:<name>" is a verified user, anything else is refused, exactly like a bad Google token.
export const fakeVerify = async (credential) => {
  const m = /^dev:([A-Za-z0-9_-]{1,32})$/.exec(String(credential))
  if (!m) throw new Error('bad token')
  return { sub: `dev-${m[1]}`, email: `${m[1]}@example.com`, email_verified: true, name: m[1] }
}

// The judges' own routes, as backend/server.js wires them: Submit for HLD, Submit for LLD with one judge runner, and the price tables. Why here too: without them a local
// copy opens the canvas and the code screen but answers 404 to Submit and to the cost meter, so no problem can be solved on it.
const startJudges = async (require, backend, componentStore) => {
  const { createHldSubmit } = require(path.join(backend, 'judge2/hld/submit'))
  const { createNodeStore } = require(path.join(backend, 'judge2/hld/load/nodeStore'))
  const { createLldSubmit } = require(path.join(backend, 'judge2/lld/submit'))
  const { loadHldPrices } = require(path.join(backend, 'services/hldPriceStore'))
  const { onAccountDeleted } = require(path.join(backend, 'services/accountDeletion'))
  const models = [require(path.join(backend, 'judge2/hld/submit/model')), require(path.join(backend, 'gates/hldPassed')).HldPassed, ...Object.values(require(path.join(backend, 'judge2/lld/submit/model')))]
  // Why only what has init(): the LLD module also exports plain values
  await Promise.all(models.filter((m) => typeof m?.init === 'function').map((m) => m.init()))
  const dir = mkdtempSync(path.join(tmpdir(), 'katta-judge-'))
  const socket = path.join(dir, 'sock')
  const runner = spawn(process.execPath, [path.join(backend, 'judge/runner/main.js'), '1'], { env: { ...process.env, JUDGE_SOCKET: socket }, stdio: 'inherit' })
  const lldSubmit = createLldSubmit({ instances: [socket], now: Date.now, blockOf: (kind) => componentStore.lookup.get(kind)?.block })
  onAccountDeleted((userId) => lldSubmit.queue.cancelUser(userId))
  await lldSubmit.queue.start()
  return {
    options: { judgeSockets: [socket], hldSubmit: createHldSubmit({ store: createNodeStore(), now: Date.now }), lldSubmit, hldPrices: await loadHldPrices() },
    // Why both: a runner left behind would keep its memory, and its socket folder is ours
    close: () => {
      runner.kill()
      rmSync(dir, { recursive: true, force: true })
    },
  }
}

// `judges` adds startJudges' routes; the contract test leaves it out, as it checks no judge and would start a second process for nothing.
// Starts everything and resolves { url, close }. port 0 picks a free port (the contract test), 4000 is the dev default.
export const startHarness = async ({ port = 4000, judges = false } = {}) => {
  const backend = path.join(API_DIR, 'backend')
  // Everything is required from the API's own node_modules, so the models register on the same mongoose the app uses
  // (a second copy of mongoose would leave the models without a connection).
  const require = createRequire(path.join(backend, 'package.json'))
  const mongoose = require('mongoose')
  const { MongoMemoryServer } = require('mongodb-memory-server')
  const createApp = require(path.join(backend, 'app.js'))
  const { loadArticles } = require(path.join(backend, 'services/articleStore.js'))
  const { loadProblems } = require(path.join(backend, 'services/problemStore.js'))
  const { loadSite } = require(path.join(backend, 'services/siteStore.js'))
  const { loadComponents } = require(path.join(backend, 'services/componentStore.js'))
  const { checkCrossRefs } = require(path.join(backend, 'services/crossRefs.js'))
  const User = require(path.join(backend, 'models/User.js'))
  const Session = require(path.join(backend, 'models/Session.js'))
  const Workspace = require(path.join(backend, 'models/Workspace.js'))
  const Progress = require(path.join(backend, 'models/Progress.js'))
  const PendingDeletion = require(path.join(backend, 'models/PendingDeletion.js'))
  const Submission = require(path.join(backend, 'models/Submission.js'))

  // the same load order as backend/server.js: articles, problems, cross-references, site, components
  const content = path.join(API_DIR, 'content')
  const store = loadArticles(path.join(content, 'articles'))
  const problemStore = loadProblems(path.join(content, 'problems'), store)
  checkCrossRefs(store, problemStore)
  const siteStore = loadSite(path.join(content, 'site.json'), store, problemStore)
  const componentStore = loadComponents(path.join(content, 'components.json'))
  // the solutions (API-DESIGN 3.1.2) load like the API's server.js does; a checkout from before the feature has no such folder, and the harness then simply has no solution route
  // (the page answers 404 there), so an older API_DIR still starts
  let solutionStore
  const solutionsDir = path.join(content, 'solutions')
  if (existsSync(solutionsDir)) {
    const { loadSolutions } = require(path.join(backend, 'services/solutionStore.js'))
    solutionStore = loadSolutions(solutionsDir, problemStore, componentStore.lookup)
  }
  const mongod = await MongoMemoryServer.create()
  await mongoose.connect(mongod.getUri(), { dbName: 'techkatta_harness' })
  // the unique indexes behind the 409 and the one-tick-per-slug rules must exist before the first request
  await Promise.all([User.init(), Session.init(), Workspace.init(), Progress.init(), PendingDeletion.init(), Submission.init()])

  const judge = judges ? await startJudges(require, backend, componentStore) : null

  const app = createApp({
    ...judge?.options,
    solutionStore,
    store,
    problemStore,
    siteStore,
    componentStore,
    verifyToken: fakeVerify,
    // not a real Google client: the harness never talks to Google
    googleClientId: 'harness-client.invalid',
    // random per run, never written anywhere
    sessionSecret: randomBytes(24).toString('hex'),
    clientOrigin: DEV_ORIGIN,
    quiet: true,
  })
  const server = await new Promise((resolve, reject) => {
    const s = app.listen(port, (err) => (err ? reject(err) : resolve(s)))
  })
  const url = `http://localhost:${server.address().port}`
  const close = async () => {
    judge?.close()
    await new Promise((resolve) => server.close(resolve))
    await mongoose.disconnect()
    await mongod.stop()
  }
  return { url, close }
}

// run directly (npm run harness): start, say so once, and stop cleanly on Ctrl-C
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const h = await startHarness({ port: Number(process.env.PORT) || 4000, judges: true })
  console.log(`Harness API ready at ${h.url} (writes accepted from ${DEV_ORIGIN}; sign in with credential dev:<name>)`)
  const stop = () => h.close().finally(() => process.exit(0))
  process.on('SIGINT', stop)
  process.on('SIGTERM', stop)
}
