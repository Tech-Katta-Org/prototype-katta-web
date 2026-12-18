// motion: the loop lengths every animated figure shares. Figures animate with SMIL on a loop: LOOP is the default length of one loop
// (figures with more steps pass their own through pace()).
// SPEED: every figure loop runs at this fraction of the length written in its figure file (owner of tech.katta.cc, 2026-11-12: "every
// animation is a bit slow"). WHY one number: figures write loop lengths as pace(14), so this speeds up or slows down all of them with
// their steps and dots staying in step.
export const SPEED = 0.7
export const pace = (s) => `${+(s * SPEED).toFixed(2)}s`
export const LOOP = pace(8)
