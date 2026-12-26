// Why one timer for the whole page: two cards, a ring and a bar all count seconds, and they must move together and cost one interval
const listeners = new Set()
let timer

// Why it returns the way out: the last listener leaving stops the timer, so no page is left ticking
export function onSecond(listener) {
  listeners.add(listener)
  timer ??= setInterval(() => listeners.forEach((each) => each()), 1000)
  return () => {
    listeners.delete(listener)
    if (listeners.size) return
    clearInterval(timer)
    timer = undefined
  }
}
