// Why this file: the numbers of one curve (a measure over the seconds of a test), kept pure for tests; no chart library

// Why 70 %: the judge calls a part nearly full from there (FORMAT of `inside`), so a curve must not disagree
const NEAR = 0.7

// Why more digits under 10: 0.997 of 1 processor must not read as 1 of 1
export const amount = (value) => value.toLocaleString('en-US', { maximumFractionDigits: value < 10 ? 3 : 1 })

export function stateOf({ peak, limit, refused }) {
  if (refused > 0 || (limit && peak >= limit)) return 'full'
  if (!limit) return ''
  return peak >= limit * NEAR ? 'near' : 'fine'
}

// Why most full first: the reader looks for what ran out. A measure without a limit can't be compared and comes last
const fullness = ({ peak, limit, refused }) => (refused > 0 ? Math.max(1, limit ? peak / limit : 1) : limit ? peak / limit : -1)
export const byFullness = (measures) => [...measures].sort((a, b) => fullness(b) - fullness(a))

// Why the highest within the second: a level may rise and fall inside it, and the peak is what ran out
export function valueAt({ points, holds }, second) {
  let value = 0
  for (const [at, v] of points) {
    if (at >= second + 1) break
    if (holds && at <= second) value = v
    else if (at >= second) value = Math.max(value, v)
  }
  return value
}

// [x, y] of the line, in seconds and values. A level holds until the next point; a flow is 0 in every second without one
export function lineOf({ points, holds }, until) {
  if (holds) {
    const line = [[0, 0]]
    for (const [at, value] of points) {
      const x = Math.min(at, until)
      line.push([x, line.at(-1)[1]], [x, value])
    }
    line.push([until, line.at(-1)[1]])
    return line
  }
  const seconds = new Map()
  for (const [at, value] of points) seconds.set(Math.floor(at), Math.max(value, seconds.get(Math.floor(at)) ?? 0))
  const line = []
  const last = Math.max(0, Math.ceil(until) - 1)
  let before = -1
  // Why only the ends of a quiet stretch: a long test then costs no more than its points
  const quiet = (from, to) => {
    if (from > to) return
    line.push([from, 0])
    if (to > from) line.push([to, 0])
  }
  for (const [second, value] of seconds) {
    if (second > last) break
    quiet(before + 1, second - 1)
    line.push([second, value])
    before = second
  }
  quiet(before + 1, last)
  return line
}

// Why a top above the limit: the dashed limit must stay in sight under the card's head
export const topOf = ({ peak, limit }) => Math.max(peak, limit ?? 0, 1) * 1.08

// the SVG path of the line in a box of `width` by `height`; `close` makes the shaded area under it
export function pathOf(measure, until, width, height, close = false) {
  const end = measure.holds ? until : Math.max(1, until - 1)
  const top = topOf(measure)
  const x = (at) => +((Math.min(at, end) / end) * width).toFixed(1)
  const y = (value) => +(height - (value / top) * height).toFixed(1)
  const line = lineOf(measure, until)
  if (!line.length) return ''
  const path = line.map(([at, value], i) => `${i ? 'L' : 'M'}${x(at)} ${y(value)}`).join(' ')
  return close ? `${path} L${x(line.at(-1)[0])} ${height} L${x(line[0][0])} ${height} Z` : path
}

// where a second stands across the box, 0 to 1, as pathOf places it
export const placeOf = ({ holds }, until, at) => Math.min(1, Math.max(0, at / (holds ? until : Math.max(1, until - 1))))

// Why said: 472, 25 and 482 stood bare, readers added them up, and each is the most of one moment at a second of its own
export const peakWords = ({ holds, at }) => `The most ${holds ? 'at one time' : 'in one second'}${at === null ? '' : `, at second ${amount(Math.floor(at))}`}`

// what a screen reader hears of the whole curve
export function spoken(measure) {
  const { name, one, peak, limit, at, refused, guess } = measure
  return [
    `${name}${one ? `, ${one}` : ''}: most ${amount(peak)}${limit ? ` of ${amount(limit)}${guess ? ' (a guess)' : ''}` : ''}`,
    at === null ? '' : ` at second ${amount(at)}`,
    refused ? `, ${amount(refused)} refused` : '',
  ].join('')
}
