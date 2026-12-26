// Why this file: the addresses of a track and the line that says it is not open, needed by pages that must not pull each other in
import { trackOf, trackQuery } from './tracks.js'

export const trackPath = (track) => `/learn/${track}${trackQuery(trackOf(track))}`
export const lessonPath = (track, slug) => `/learn/${track}/${slug}${trackQuery(trackOf(track))}`
// Why on every page of an unopened track: whoever got the address must know that the page is not open yet
export const Draft = ({ track }) => (trackOf(track).open ? null : <p className="draft">Preview. This page is not open to readers yet.</p>)
