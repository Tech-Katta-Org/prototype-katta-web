// figs: the article figures, by id. tech.katta.cc draws a figure only for the articles that have been rewritten for its 3D look (one at a
// time, owner 2026-12-06); every other figure block shows its caption alone, as the plain line it used to be. This site does the same, so the
// drawn figures are exactly the modules in this folder (<section>/<article>.jsx, each exporting FIGS { id: { C, ar, title } }) and adding
// the next article's figures is one file dropped here: nothing is registered by hand.
// WHY lazy: an article page loads only the module its own figures are in (a few tens of KB), never all of them, so the page stays small.
// Which module draws which figure comes from the modules themselves at build time (figs-manifest.js, the virtual module below).
import manifest from 'virtual:fig-manifest'

// WHY not aws/: those are drawings of syscode's AWS track (figs-manifest.js leaves them out too), and must not be chunks of this site
const modules = import.meta.glob(['./*/*.jsx', '!./aws/*.jsx'])
const drawn = {}
const loading = {}
let phoneFigs = null

// a figure id some module draws; an id it does not know is a figure without a drawing (caption only), never an error
export const knownFig = (id) => Object.hasOwn(manifest, id)
// the figure { C, ar, title }, once its module has loaded (loadFig)
export const figOf = (id) => drawn[id]
// the portrait drawing for a phone, once phone.jsx has loaded (loadPhoneFigs)
export const phoneOf = (id) => (phoneFigs ? phoneFigs[id] : undefined)

// A module that cannot be fetched rejects; the failure is forgotten so the next figure of that module tries again (the browser
// remembers a failed import, so a retry in the same page cannot succeed, but a later page view can).
const load = (m) => (loading[m] ||= modules[`./${m}.jsx`]().then((x) => {
  if (!x || !x.FIGS) throw new Error(`no FIGS in ${m}`)
  Object.assign(drawn, x.FIGS)
}).catch((e) => { delete loading[m]; throw e }))

// load the module that draws this figure
export const loadFig = (id) => (knownFig(id) ? load(manifest[id]) : Promise.resolve())
// the portrait drawings are data for a few figures; they load only when a phone shows a figure
export const loadPhoneFigs = () => (loading.phone ||= import('./phone.jsx').then((x) => { phoneFigs = x.PHONE_FIGS }).catch((e) => { delete loading.phone; throw e }))
