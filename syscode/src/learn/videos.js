// Why a plain list: adding a video to an article is then one line, for example  'redis': true  (as renovate's learn/videos.js)
export const VIDEOS = Object.freeze({})

const WATCH = 'https://video.katta.cc/watch/'

// Why `videos` is a parameter: both states are tested while the list is still empty
export const videoUrl = (slug, videos = VIDEOS) => (Object.hasOwn(videos, slug) ? `${WATCH}${encodeURIComponent(slug)}` : null)
