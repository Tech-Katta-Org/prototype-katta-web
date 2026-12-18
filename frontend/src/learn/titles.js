// titles: the second, heavier line of a title that has no colon in it. tech.katta.cc's interview-question titles are short
// ("URL shortener") and its page sets a second line under them (site3d/scripts/articles.js SECOND); the other articles carry theirs
// after a colon. Keyed by slug and kept in one place so a new title is one line, as videos.js does for videos.
export const SECOND = Object.freeze({
  'how-to-answer': 'Promise, trace, push, settle', 'core-concepts-guide': 'Nine ideas behind almost every design', 'technologies-guide': 'The names you should be able to explain',
  'patterns-guide': 'The moves that keep coming back', 'questions-guide': 'What each one is really testing',
  'url-shortener': 'Short codes and fast redirects', 'file-sync': 'Big files, chunks and conflicts', 'restaurants-near-me': 'Searching by place',
  'grocery-delivery': 'Stock, slots and riders in ten minutes', 'ticket-booking': 'One seat, thousands of buyers', 'photo-sharing': 'Uploads, resizing and a fast feed',
  'news-feed': 'Fan-out to millions of followers', 'dating-swipes': 'Matches without scanning everyone', 'coding-judge': 'Running untrusted code safely',
  'chat-app': 'Delivery, order and presence', notifications: 'Reaching people once, not twice', payments: 'Never charging twice', 'job-scheduler': 'Run it once, at the right time',
  'web-crawler': 'Billions of pages, politely', leaderboard: 'Ranks that update live', 'ad-clicks': 'Counting every click exactly', 'key-value-store': 'Replicas, quorums and failures',
  'shared-editor': 'Two people, one document', 'rider-dispatch': 'Matching riders to orders', 'video-streaming': 'Millions watching at once', 'menu-search': 'Finding a dish from a few letters',
  'ind-vs-pak': 'The biggest live audience of the year',
  'upi-switch': 'Idempotency, timeouts and reversals', 'tatkal-booking': 'A huge spike at 10:00 sharp', 'ipl-live-streaming': 'A CDN, an origin shield and a crore viewers',
})
