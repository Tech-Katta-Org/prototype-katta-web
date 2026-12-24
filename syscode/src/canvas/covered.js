// Why this file: Fit must centre the drawing in the part of the panel the settings card does not cover, in both views
export function coveredBy(view) {
  const card = view?.parentElement?.querySelector('.settings')
  return card ? card.offsetWidth + 8 : 0
}
