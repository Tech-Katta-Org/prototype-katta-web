// connect: the Connect tool's two-press rule (FRONTEND.md 5.4), shared by both views so they behave the same. Press a part to start an arrow, press another to finish it;
// pressing the same part again cancels. A drag from one part and a release on another is the same two presses, which is why the 3D view needs no special gesture.
export const idle = () => ({ from: null })

// The next state, and the arrow to make when this press completes one.
export const press = (state, id) => {
  if (state.from === null) return { state: { from: id }, connect: null }
  if (state.from === id) return { state: idle(), connect: null }
  return { state: idle(), connect: [state.from, id] }
}
