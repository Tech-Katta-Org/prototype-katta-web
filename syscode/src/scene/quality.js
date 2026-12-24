// Why a floor of 1: below one pixel per CSS pixel text and edges visibly blur
export const lowerRatio = (ratio, frameMs) => (frameMs > 1000 / 40 ? Math.max(1, ratio - 0.25) : ratio)

// Why one place: what a weak device pays for is decided here, not spread over the scene
export const quality = () => ({
  // above 2x costs frames and shows nothing more
  pixelRatio: Math.min(2, globalThis.devicePixelRatio || 1),
  // sharp enough for a few parts at a quarter of the memory of 2048
  shadowSize: 1024,
  // the motion is slow, so 30 pictures a second look the same and save battery
  frameMs: 1000 / 30,
})
