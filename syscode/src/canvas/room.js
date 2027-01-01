// Why this file: the card of a chosen part was as tall as the drawing, about 280 px on a 700 px window, with the height below it unused

// Why the same width as the stacked layout of problem.css: there the page itself scrolls, and "the window's foot" moves with it
export const STACKED = 900
// Why a least: a very low window must still leave a card that can be scrolled
const LEAST = 160

// Why pure: the one sum of the height is tested in Node
export const roomFor = (top, height) => Math.max(LEAST, Math.floor(height - top - 8))

// Why told by the side it would move to: at its end, or with nothing to scroll, the wheel would go on to what is around the card
export const scrollsOn = ({ scrollTop, scrollHeight, clientHeight }, down) => (down < 0 ? scrollTop > 0 : scrollTop + clientHeight < scrollHeight - 1)

// Keeps the card as tall as the window allows, and the wheel over it its own. Answers the function that undoes both
export function fitCard(card, view = window) {
  // Why only on the problem page: a lesson's drawing has its text below, which the card must not cover
  const draw = card.closest('.panel.canvas') && card.parentElement
  const size = () => {
    card.style.maxHeight = view.innerWidth > STACKED ? `${roomFor(card.getBoundingClientRect().top, view.innerHeight)}px` : ''
  }
  // Why not passive: only so can the wheel be kept from the page. Why not with Ctrl: that is the browser's own zoom
  const wheel = (event) => {
    if (!event.ctrlKey && event.deltaY && !scrollsOn(card, event.deltaY)) event.preventDefault()
  }
  card.addEventListener('wheel', wheel, { passive: false })
  // Why watched: a bar that appears above, the splitter and full screen all move the card's top or the window's foot
  const watch = draw && new view.ResizeObserver(size)
  if (watch) {
    watch.observe(draw)
    view.addEventListener('resize', size)
  }
  return () => {
    card.removeEventListener('wheel', wheel)
    watch?.disconnect()
    view.removeEventListener('resize', size)
  }
}
