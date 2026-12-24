// Why apart: the sign-out question and the delete dialog name the same things the same way
// Why singular by cutting the s: every key is a plain plural or a word that stays as it is
export const inWords = (counts) =>
  Object.entries(counts)
    .filter(([, n]) => n)
    .map(([word, n]) => (word === 'code' ? `code for ${n} problem${n === 1 ? '' : 's'}` : `${n} ${n === 1 ? word.replace(/s$/, '') : word}`))
    .join(', ')
