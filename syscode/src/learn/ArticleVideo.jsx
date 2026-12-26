// Why this file: the video's place is on every article of a track that has videos, with or without one, so the text below never moves on the day one comes
import { Icon } from '../shell/icons.jsx'
import { VIDEOS, videoUrl } from './videos.js'

export function ArticleVideo({ slug, title, no, videos = VIDEOS }) {
  const src = videoUrl(slug, videos)
  return (
    <section className="lsheet lvideo" id="video" aria-labelledby="video-h">
      <p id="video-h">{`Video · ${no}`}</p>
      {src ? (
        // the same settings as renovate's player
        <iframe src={src} title={`Video: ${title}`} loading="lazy" allow="fullscreen; picture-in-picture" allowFullScreen />
      ) : (
        <div>
          <Icon name="play" />
          <b>The video for this article is on its way.</b>
          <span>Everything it will cover is in the text below.</span>
        </div>
      )}
    </section>
  )
}
