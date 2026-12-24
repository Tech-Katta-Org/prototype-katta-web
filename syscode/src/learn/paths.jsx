// Why this file: the addresses of the track and the line that says it is not open, needed by pages that must not pull each other in
import { TRACK } from './system-design/track.js'
import { trackOf, trackQuery } from './tracks.js'

export const trackPath = () => `/learn/${TRACK}${trackQuery(trackOf(TRACK))}`
export const lessonPath = (slug) => `/learn/${TRACK}/${slug}${trackQuery(trackOf(TRACK))}`
// Why on every page of an unopened track: whoever got the address must know that the page is not open yet
export const Draft = () => (trackOf(TRACK).open ? null : <p className="draft">Preview. This page is not open to readers yet.</p>)
