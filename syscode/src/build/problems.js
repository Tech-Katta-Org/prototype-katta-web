// Why its own short list: these problems belong to the judge engine (judge-engine, problems/), which has its own rules and tests for them.
// `version` must be the one in the engine's settings.yaml: it refuses another, so an old page can't be judged by new rules
export const BUILD_PROBLEMS = [
  { slug: 'short-links', version: 1, title: 'Short links', level: 'Easy', about: 'Turn long addresses into short ones and count every open.' },
  { slug: 'score-board', version: 1, title: 'Score board', level: 'Easy', about: 'Count every score once and show the ten best players.' },
  { slug: 'hotel-rooms', version: 1, title: 'Hotel rooms', level: 'Med.', about: 'Book rooms by the night and never sell one twice.' },
  { slug: 'note-search', version: 1, title: 'Note search', level: 'Med.', about: 'Store notes, change them and find them by their words.' },
  { slug: 'group-chat', version: 1, title: 'Group chat', level: 'Med.', about: 'Store messages in order and buzz every phone once.' },
  { slug: 'wallet', version: 1, title: 'Wallet', level: 'Hard', about: 'Move money between wallets without losing or making any.' },
  { slug: 'ticket-shop', version: 1, title: 'Ticket shop', level: 'Hard', about: 'Hold a seat, take the money and hand out the ticket.' },
]
export const buildProblem = (slug) => BUILD_PROBLEMS.find((p) => p.slug === slug)
