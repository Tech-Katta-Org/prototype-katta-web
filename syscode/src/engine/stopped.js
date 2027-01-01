// Why this file: Run or Submit with something wrong must not look like a dead button: it says so beside the button and shows the place

// Why not every file: the code screen opened by itself on Balancer.yaml, which has nothing to write. A part with only
// settings is set on its card, so without a line to show it is marked on the canvas
export const opensFile = ({ id, line }, files) => files.some((one) => one.id === id && (line > 0 || one.kind !== 'settings'))

// `problems` as useCheck gives them; answers where to go and what to say. A line in a part's code is what a reader calls an error in the code
export function stopped(problems, files, names) {
  const inFile = (one) => one.line && files.find((file) => file.id === one.id)
  const first = problems.find((one) => inFile(one)?.kind === 'code') ?? problems.find(inFile) ?? problems[0]
  const file = inFile(first)
  const what = !file ? 'Your design has something to put right' : file.kind === 'code' ? 'Your code has an error' : 'A file of your design has an error'
  const where = [names.get(first.id), first.line && `line ${first.line}`].filter(Boolean).join(', ')
  return { at: first, words: `${what}${where ? ` (${where})` : ''}: ${first.words.replace(/\.$/, '')}. Nothing was sent.` }
}
