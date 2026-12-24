// Why one place: what a weak device pays for is decided here, not spread over the scene
export const quality = () => ({
  // above 2x costs frames and shows nothing more
  pixelRatio: Math.min(2, globalThis.devicePixelRatio || 1),
  // sharp enough for a few parts at a quarter of the memory of 2048
  shadowSize: 1024,
  // the motion is slow, so 30 pictures a second look the same and save battery
  frameMs: 1000 / 30,
})
