// Why this file: from a failure to the article that explains its cause. A lesson stood ready under Learn, and nothing in a
// failed result led to it. Only the judge's own sentences for a cause are listed, each with a part of an article that was
// read and is about just that; a cause that is not here gets no link, as a guess would send the reader the wrong way
const READ = [
  [/database's one machine was lost, and without a standby|standby of PostgreSQL takes/, 'postgresql', 'h-the-machine-dies', 'The machine dies (PostgreSQL)'],
  [/the database takes at most [\d,]+ connections/, 'postgresql', 'h-too-many-connections', 'Too many connections (PostgreSQL)'],
  [/answered by a copy \(a replica or reader address\) that was still behind/, 'scaling-reads', 'h-step-2-more-servers-that-can-answer', 'A copy that is a little behind (Scaling reads)'],
]

// { to, words } or null
export function readMore(words) {
  const [, slug, part, title] = READ.find(([form]) => form.test(words)) ?? []
  return slug ? { to: `/learn/system-design/${slug}#${part}`, words: title } : null
}
