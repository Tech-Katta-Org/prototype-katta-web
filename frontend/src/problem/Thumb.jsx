// Thumb: one part's picture in the sidebar. The 3D render when it exists (world/thumbs.js), else a flat swatch in the kind's pastel, so a reader with no 3D still sees which colour is which.
// It is presentational: the sidebar looks the theme up once and passes it, because 190 rows each subscribing to the theme would be 190 listeners for one value.
import { thumbFor } from '../world/thumbs.js'

export const Thumb = ({ kind, theme }) => {
  const src = thumbFor(kind, theme)
  return src ? <img className="thumb" src={src} alt="" width="36" height="36" draggable={false} /> : <span className={`thumb flat k-${kind}`} aria-hidden="true" />
}
