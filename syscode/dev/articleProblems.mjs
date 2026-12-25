// Why this file: "used in" is found through the guides, and many of these articles have none that leads to a problem yet, so the
// problems each one prepares for are named by hand. dev/articles.mjs lists them first and stops the build on a slug syscode lacks.
export const ARTICLE_PROBLEMS = {
  caching: ['google-maps-hours', 'google-news', 'news-feed'],
  sharding: ['uber-driver-location', 'chat-message-store', 'x-polls'],
  'numbers-to-know': ['url-shortener', 'paste-bin'],
  'database-indexing': ['ebay-purchase-history', 'chat-message-store'],
  'scaling-reads': ['amazon-recently-viewed', 'zillow-saved-homes', 'news-feed'],
  'scaling-writes': ['shopify-import', 'notification-sender'],
  contention: ['instagram-names', 'ticket-booking', 'amazon-gift-cards'],
  'real-time-updates': ['order-status-updates', 'ind-vs-pak-live-score'],
  'long-jobs': ['shopify-import', 'notification-sender'],
  workflows: ['playstation-order', 'amazon-gift-cards'],
  'big-files': ['image-serving'],
  'api-gateways': ['rate-limiter', 'google-maps-api-keys'],
  'kafka-in-practice': ['notification-sender', 'shopify-import'],
  redis: ['rate-limiter', 'google-maps-hours'],
  dynamodb: ['ebay-purchase-history', 'chat-message-store'],
  cassandra: ['chat-message-store', 'ebay-purchase-history'],
}
