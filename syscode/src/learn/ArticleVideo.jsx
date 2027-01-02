// Why this file: the player of an article's video. Where there is none yet there is no box at all
import { VIDEOS, videoUrl } from './videos.js'

export function ArticleVideo({ slug, title, no, videos = VIDEOS }) {
  const src = videoUrl(slug, videos)
  if (!src) return null
  return (
    <section className="lsheet lvideo" id="video" aria-labelledby="video-h">
      <p id="video-h">{`Video · ${no}`}</p>
      {/* the same settings as renovate's player */}
      <iframe src={src} title={`Video: ${title}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
    </section>
  )
}
