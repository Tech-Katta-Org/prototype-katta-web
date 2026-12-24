// Why one list: the row, the router and the page must agree on which tracks exist. Plain JS, so node tests can read it.
export const TRACKS = [
  // line: kept short so it fits two lines of a card; about: says what is planned, with no date or promise
  { slug: 'system-design', title: 'Learn System Design', line: 'How large systems are put together', about: 'It will explain how the parts of a large system fit together and why each one is there.' },
  { slug: 'aws', title: 'Learn AWS', line: 'The services of AWS, in plain words', about: 'It will explain the main AWS services and when each one is the right choice.' },
  { slug: 'azure', title: 'Learn Azure', line: 'The services of Azure, in plain words', about: 'It will explain the main Azure services and when each one is the right choice.' },
  { slug: 'gcp', title: 'Learn Google Cloud Platform', line: 'The services of Google Cloud, in plain words', about: 'It will explain the main Google Cloud services and when each one is the right choice.' },
]

// Why find: a plain object lookup would also answer to names like "constructor" typed into the address
export const trackOf = (slug) => TRACKS.find((track) => track.slug === slug)
