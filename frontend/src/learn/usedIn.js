// "Used in", beside an article (tech.katta.cc's used-in.js, the same table): the interview guides that lean on a concept or a component and,
// beside a guide's answer, the concepts and components it leans on. One table, read both ways. WHY it is kept by hand there and here: it
// records what each answer actually relies on, most important first, which no field of the article says. A slug the article list does not
// have is skipped where it is drawn, so a row can be listed before its article is published.
export const USES = {
  'url-shortener': ['caching', 'sharding', 'database-indexing', 'scaling-reads', 'data-modelling', 'redis'],
  'file-sync': ['big-files', 'real-time-updates', 'api-design', 'sharding'],
  'restaurants-near-me': ['nearby-search', 'database-indexing', 'caching', 'scaling-reads', 'redis', 'elasticsearch'],
  'grocery-delivery': ['contention', 'caching', 'real-time-updates', 'nearby-search'],
  'ticket-booking': ['contention', 'workflows', 'sharding', 'redis', 'postgresql'],
  'photo-sharing': ['big-files', 'long-jobs', 'caching', 'sharding', 'scaling-reads'],
  'news-feed': ['caching', 'scaling-reads', 'scaling-writes', 'real-time-updates', 'long-jobs', 'redis', 'kafka-in-practice'],
  'dating-swipes': ['nearby-search', 'contention', 'scaling-writes', 'redis'],
  'coding-judge': ['long-jobs', 'scaling-writes', 'api-design', 'real-time-updates'],
  'chat-app': ['real-time-updates', 'networking-essentials', 'sharding', 'consistent-hashing', 'cassandra'],
  notifications: ['long-jobs', 'scaling-writes', 'real-time-updates', 'workflows', 'kafka-in-practice'],
  payments: ['workflows', 'contention', 'change-capture', 'cap-theorem', 'postgresql', 'temporal'],
  'job-scheduler': ['long-jobs', 'scaling-writes', 'contention', 'workflows', 'temporal', 'zookeeper'],
  'web-crawler': ['long-jobs', 'scaling-writes', 'sketches', 'contention', 'kafka-in-practice'],
  leaderboard: ['sharding', 'caching', 'scaling-writes', 'real-time-updates', 'redis'],
  'ad-clicks': ['scaling-writes', 'time-series', 'sketches', 'numbers-to-know', 'kafka-in-practice', 'flink'],
  'key-value-store': ['consistent-hashing', 'sharding', 'cap-theorem', 'cassandra', 'dynamodb', 'zookeeper'],
  'shared-editor': ['real-time-updates', 'contention', 'networking-essentials'],
  'rider-dispatch': ['nearby-search', 'real-time-updates', 'contention', 'numbers-to-know', 'redis'],
  'video-streaming': ['big-files', 'caching', 'long-jobs', 'networking-essentials'],
  'menu-search': ['database-indexing', 'caching', 'sharding', 'elasticsearch'],
  'ind-vs-pak': ['real-time-updates', 'caching', 'scaling-reads', 'numbers-to-know', 'networking-essentials', 'api-gateways'],
  'upi-switch': ['contention', 'workflows', 'api-design', 'cap-theorem'],
  'tatkal-booking': ['contention', 'scaling-writes', 'api-gateways', 'redis'],
  'ipl-live-streaming': ['caching', 'networking-essentials', 'big-files'],
};

/** the problems that use a concept or component (problem slugs, in list order), or, for a problem, what it uses (slugs) */
export function usedIn(slug) {
  if (USES[slug]) return USES[slug].slice();
  return Object.keys(USES).filter((p) => USES[p].includes(slug));
}
