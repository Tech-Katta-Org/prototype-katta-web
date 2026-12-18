// card: where a part card goes and which article it links, as pure functions (PartCard.jsx only draws). Pure so a test can check the placement rules.
import { PART_INFO } from './system.js'

// The card is 300 px wide (CSS: 18.75rem) and about 260 px tall (280 with slack) at the design size: these keep it inside the window when its part is near an edge.
const CARD_W = 300
const CARD_H = 280

// How far the page may scroll before the card closes: the story moves on, and a card about a part that has left the screen is just noise.
export const CLOSE_AFTER_SCROLL = 80

// Where the card goes: beside its part on a wide screen (anchor = the part's client point), or a bottom sheet on phones and when no anchor is known.
// `scale` (default 1) is the page's ui scale: the card is drawn in rem, so on a wide screen it is bigger in real pixels, and the sizes and gaps that keep it inside
// the window must grow with it or it would run off the right or bottom edge. (The 760 is a window width, not a size, so it does not scale.)
export const cardPosition = (anchor, width, height, scale = 1) => {
  if (width <= 760 || !anchor) return null
  const pad = 16 * scale
  return { left: Math.min(Math.max(anchor.x + 24 * scale, pad), width - CARD_W * scale - pad), top: Math.min(Math.max(anchor.y - 60 * scale, pad), height - CARD_H * scale) }
}

// The matching article, only when the loaded list has it (the prototype has few articles; a link to a missing page is worse than no link).
export const articleFor = (kind, articles) => {
  const info = PART_INFO[kind]
  if (!info || !info.article || !articles) return null
  return articles.find((a) => a.slug === info.article) || null
}
