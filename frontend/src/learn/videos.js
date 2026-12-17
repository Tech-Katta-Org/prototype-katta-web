// videos: which articles have a video on video.katta.cc (as tech.katta.cc's videos.js). A plain map, so adding a video is one
// line. Empty for now: the prototype has none, and the page shows no slot rather than an "on its way" placeholder (FRONTEND.md 3.6).
export const VIDEOS = Object.freeze({})

const WATCH = 'https://video.katta.cc/watch/'

// the embed address for an article, or null when it has no video
export const videoUrl = (slug, videos = VIDEOS) => (Object.prototype.hasOwnProperty.call(videos, slug) ? `${WATCH}${encodeURIComponent(slug)}` : null)
