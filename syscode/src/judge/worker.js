// Why a worker: a long run must not freeze the drawing, and only this file and its chunk carry the judge
import * as judge from '../data/judge.js'
import { makeHandler } from './handle.js'

// Why marked: a file that did not arrive is mended by a reload, a failure inside the judge is not
const texts = (slug) =>
  import(`../data/judge/${slug}.js`).then(
    (module) => module.default,
    () => Promise.reject(Object.assign(new Error('missing'), { missing: true })),
  )
// Why a loader of its own: the hidden tests are fetched at a Submit and never before
const hidden = (slug) =>
  import(`../data/judge-hidden/${slug}.js`).then(
    (module) => module.default,
    () => Promise.reject(Object.assign(new Error('missing'), { missing: true })),
  )
// Why one import per cloud: a table is fetched when its cloud is chosen, and the browser keeps it for the visit
const prices = (cloud) =>
  import(`../data/prices/${cloud}.js`).then(
    (module) => module.default,
    () => Promise.reject(Object.assign(new Error('missing'), { missing: true })),
  )
const handle = makeHandler({ judge, texts, hidden, prices })

self.onmessage = async ({ data }) => {
  try {
    self.postMessage({ id: data.id, answer: await handle(data) })
  } catch (error) {
    // Why no message text: it could hold a part of the drawing, and the reader is told in our own words
    self.postMessage({ id: data.id, failed: error?.missing ? 'missing' : 'error' })
  }
}
// tells the page that the script arrived, so a later failure is a crash and not a missing file
self.postMessage({ ready: true })
